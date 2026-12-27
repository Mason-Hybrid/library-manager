package vn.edu.library.modules.assistant;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.List;
import org.junit.jupiter.api.Test;
import vn.edu.library.modules.assistant.client.GeminiClient;
import vn.edu.library.modules.assistant.service.LibraryAssistantService;
import vn.edu.library.modules.catalog.domain.BookTitle;
import vn.edu.library.modules.catalog.domain.DocType;
import vn.edu.library.modules.catalog.service.ICatalogService;

class GeminiClientTest {
    private final ObjectMapper mapper = new ObjectMapper();
    private final GeminiClient client = new GeminiClient(
        mapper, "", "gemini-3.5-flash-lite", "https://generativelanguage.googleapis.com/v1beta", 10
    );

    @Test
    void parsePlainAndFencedJson() {
        JsonNode plain = client.parseJsonText("{\"answer\":\"Xin chào\",\"recommendedTitleIds\":[\"T01\"]}");
        assertThat(plain.path("answer").asText()).isEqualTo("Xin chào");

        JsonNode fenced = client.parseJsonText("```json\n{\"answer\":\"Chào bạn\",\"recommendedTitleIds\":[]}\n```");
        assertThat(fenced.path("answer").asText()).isEqualTo("Chào bạn");
    }

    @Test
    void parseInvalidJsonThrowsGeminiCallException() {
        assertThatThrownBy(() -> client.parseJsonText("not-json"))
            .isInstanceOf(GeminiClient.GeminiCallException.class);
        assertThatThrownBy(() -> client.parseJsonText("[1,2,3]"))
            .isInstanceOf(GeminiClient.GeminiCallException.class);
    }

    @Test
    void filterAndEnrichDropsHallucinatedTitleIds() throws Exception {
        var real = List.of(
            new ICatalogService.TitleSummary(
                new BookTitle("T01", "978-0", "Kiến trúc và thiết kế phần mềm", "Nguyễn Văn A", "NXB GD", 2024, DocType.TEXTBOOK, true),
                1, 1, false, List.of("Kho chính - GT-A01")
            )
        );
        JsonNode json = mapper.readTree("""
            {
              "answer": "Gợi ý",
              "recommendedTitleIds": ["T01", "T999", "t01"],
              "reasons": {"T01": "Đúng chủ đề kiến trúc"}
            }
            """);
        var out = LibraryAssistantService.filterAndEnrichRecommendations(json, real);
        assertThat(out).hasSize(1);
        assertThat(out.get(0).titleId()).isEqualTo("T01");
        assertThat(out.get(0).availableCount()).isEqualTo(1);
        assertThat(out.get(0).reason()).isEqualTo("Đúng chủ đề kiến trúc");
    }
}
