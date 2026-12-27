package vn.edu.library.modules.assistant.client;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ArrayNode;
import com.fasterxml.jackson.databind.node.ObjectNode;
import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.List;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import vn.edu.library.modules.assistant.domain.ChatTurn;

/** Goi Google Gemini API (generateContent) qua Java 21 HttpClient; khong log hay nhung khoa API vao URL. */
@Component
public class GeminiClient {
    private static final Logger log = LoggerFactory.getLogger(GeminiClient.class);

    private final ObjectMapper mapper;
    private final String apiKey;
    private final String model;
    private final String baseUrl;
    private final Duration timeout;
    private final HttpClient httpClient;

    public GeminiClient(
        ObjectMapper mapper,
        @Value("${library.ai.api-key:}") String apiKey,
        @Value("${library.ai.model:gemini-3.5-flash-lite}") String model,
        @Value("${library.ai.base-url:https://generativelanguage.googleapis.com/v1beta}") String baseUrl,
        @Value("${library.ai.timeout-seconds:15}") int timeoutSeconds
    ) {
        this.mapper = mapper;
        this.apiKey = apiKey == null ? "" : apiKey.trim();
        this.model = (model == null || model.isBlank()) ? "gemini-3.5-flash-lite" : model.trim();
        this.baseUrl = (baseUrl == null || baseUrl.isBlank())
            ? "https://generativelanguage.googleapis.com/v1beta"
            : baseUrl.trim().replaceAll("/+$", "");
        this.timeout = Duration.ofSeconds(Math.max(3, Math.min(timeoutSeconds, 45)));
        this.httpClient = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(Math.min(10, Math.max(3, timeoutSeconds))))
            .build();
    }

    public boolean isConfigured() {
        return !apiKey.isEmpty();
    }

    public String getModel() {
        return model;
    }

    /** Goi Gemini va tra ve JsonNode tu response JSON co cau truc. */
    public JsonNode generateJson(String systemInstruction, List<ChatTurn> history, String userPrompt) {
        if (!isConfigured()) {
            throw new GeminiCallException("Chưa cấu hình GEMINI_API_KEY.");
        }
        String endpoint = baseUrl + "/models/" + model + ":generateContent";
        String bodyJson = buildRequestBody(systemInstruction, history, userPrompt);

        HttpRequest req = HttpRequest.newBuilder(URI.create(endpoint))
            .timeout(timeout)
            .header("Content-Type", "application/json; charset=UTF-8")
            .header("x-goog-api-key", apiKey)
            .POST(HttpRequest.BodyPublishers.ofString(bodyJson, StandardCharsets.UTF_8))
            .build();

        try {
            HttpResponse<String> res = httpClient.send(req, HttpResponse.BodyHandlers.ofString(StandardCharsets.UTF_8));
            if (res.statusCode() < 200 || res.statusCode() >= 300) {
                String detail = extractErrorDetail(res.body());
                log.warn("Gemini API tra ma HTTP {} (model={}): {}", res.statusCode(), model, detail);
                throw new GeminiCallException("Gemini API trả mã HTTP " + res.statusCode());
            }
            return extractJsonFromResponse(res.body());
        } catch (GeminiCallException e) {
            throw e;
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            log.warn("Bi ngat khi goi Gemini API (model={})", model);
            throw new GeminiCallException("Yêu cầu tới Gemini bị gián đoạn.", e);
        } catch (IOException e) {
            log.warn("Loi mang khi goi Gemini API (model={}): {}", model, e.getMessage());
            throw new GeminiCallException("Không thể kết nối Gemini API.", e);
        }
    }

    String buildRequestBody(String systemInstruction, List<ChatTurn> history, String userPrompt) {
        ObjectNode root = mapper.createObjectNode();

        ObjectNode sys = root.putObject("systemInstruction");
        sys.putArray("parts").addObject().put("text", systemInstruction);

        ArrayNode contents = root.putArray("contents");
        if (history != null && !history.isEmpty()) {
            int start = Math.max(0, history.size() - 6);
            for (int i = start; i < history.size(); i++) {
                ChatTurn turn = history.get(i);
                if (turn == null || turn.text() == null || turn.text().isBlank()) continue;
                String role = "model".equalsIgnoreCase(turn.role()) || "assistant".equalsIgnoreCase(turn.role())
                    ? "model" : "user";
                String text = turn.text().trim();
                if (text.length() > 1000) text = text.substring(0, 1000);
                ObjectNode msg = contents.addObject();
                msg.put("role", role);
                msg.putArray("parts").addObject().put("text", text);
            }
        }
        ObjectNode lastUser = contents.addObject();
        lastUser.put("role", "user");
        lastUser.putArray("parts").addObject().put("text", userPrompt);

        ObjectNode genCfg = root.putObject("generationConfig");
        genCfg.put("temperature", 0.3);
        genCfg.put("maxOutputTokens", 2048);
        genCfg.put("responseMimeType", "application/json");
        if (model.contains("2.5")) {
            genCfg.putObject("thinkingConfig").put("thinkingBudget", 0);
        }

        try {
            return mapper.writeValueAsString(root);
        } catch (IOException e) {
            throw new GeminiCallException("Không tạo được dữ liệu gửi Gemini.", e);
        }
    }

    JsonNode extractJsonFromResponse(String responseBody) {
        try {
            JsonNode root = mapper.readTree(responseBody);
            JsonNode candidates = root.path("candidates");
            if (!candidates.isArray() || candidates.isEmpty()) {
                throw new GeminiCallException("Gemini không trả về kết quả.");
            }
            JsonNode parts = candidates.get(0).path("content").path("parts");
            StringBuilder sb = new StringBuilder();
            if (parts.isArray()) {
                for (JsonNode part : parts) {
                    if (part.path("thought").asBoolean(false)) continue;
                    String t = part.path("text").asText("");
                    if (!t.isEmpty()) sb.append(t);
                }
            }
            String raw = sb.toString().trim();
            if (raw.isEmpty()) {
                throw new GeminiCallException("Phản hồi Gemini trống.");
            }
            return parseJsonText(raw);
        } catch (GeminiCallException e) {
            throw e;
        } catch (IOException e) {
            throw new GeminiCallException("Không đọc được phản hồi từ Gemini.", e);
        }
    }

    /** Loai bo khoi ```json ... ``` neu mo hinh boc markdown truoc khi doc JSON. */
    public JsonNode parseJsonText(String raw) {
        String cleaned = raw == null ? "" : raw.trim();
        if (cleaned.startsWith("```")) {
            int firstNewline = cleaned.indexOf('\n');
            if (firstNewline >= 0) {
                cleaned = cleaned.substring(firstNewline + 1);
            }
            if (cleaned.endsWith("```")) {
                cleaned = cleaned.substring(0, cleaned.length() - 3);
            }
            cleaned = cleaned.trim();
        }
        try {
            JsonNode node = mapper.readTree(cleaned);
            if (!node.isObject()) {
                throw new GeminiCallException("Kết quả JSON từ Gemini không phải đối tượng hợp lệ.");
            }
            return node;
        } catch (IOException e) {
            throw new GeminiCallException("Không phân tích được JSON từ Gemini.", e);
        }
    }

    private String extractErrorDetail(String responseBody) {
        if (responseBody == null || responseBody.isBlank()) {
            return "";
        }
        try {
            JsonNode err = mapper.readTree(responseBody).path("error");
            String status = err.path("status").asText("");
            String message = err.path("message").asText("").replaceAll("\\s+", " ").trim();
            String combined = status.isEmpty() ? message : (message.isEmpty() ? status : status + " - " + message);
            return combined.length() > 220 ? combined.substring(0, 220) : combined;
        } catch (IOException ignored) {
            return "";
        }
    }

    public static class GeminiCallException extends RuntimeException {
        public GeminiCallException(String message) { super(message); }
        public GeminiCallException(String message, Throwable cause) { super(message, cause); }
    }
}
