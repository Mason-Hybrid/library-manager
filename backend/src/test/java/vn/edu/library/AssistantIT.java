package vn.edu.library;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

@AutoConfigureMockMvc
class AssistantIT extends AbstractIT {
    @Autowired MockMvc mvc;
    @Autowired ObjectMapper mapper;

    private String login(String username) throws Exception {
        String body = mvc.perform(post("/api/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"username\":\"" + username + "\",\"password\":\"matkhau123\"}"))
            .andExpect(status().isOk())
            .andReturn().getResponse().getContentAsString();
        return mapper.readTree(body).path("token").asText();
    }

    @Test
    void statusAndChatWorkWithRealDatabase() throws Exception {
        mvc.perform(get("/api/assistant/status"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.samplePrompts").isArray());

        // Recommendation grounded in PostgreSQL
        mvc.perform(post("/api/assistant/chat")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"question\":\"Gợi ý sách kiến trúc phần mềm còn bản\",\"history\":[]}"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.answer").isNotEmpty())
            .andExpect(jsonPath("$.recommendations[0].titleId").value("T01"));

        // Policy question
        mvc.perform(post("/api/assistant/chat")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"question\":\"Sinh viên được mượn tối đa bao nhiêu giáo trình?\",\"history\":[]}"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.answer").value(org.hamcrest.Matchers.containsString("Sinh viên")));

        // Personal account question when logged in as sv001
        String sv001Token = login("sv001");
        String resBody = mvc.perform(post("/api/assistant/chat")
                .header("Authorization", "Bearer " + sv001Token)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"question\":\"Tài khoản của tôi có phiếu đặt nào không?\",\"history\":[]}"))
            .andExpect(status().isOk())
            .andReturn().getResponse().getContentAsString();
        assertThat(resBody).contains("Cơ sở dữ liệu");

        // Validation: blank & oversized
        mvc.perform(post("/api/assistant/chat")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"question\":\"   \"}"))
            .andExpect(status().isBadRequest());

        String tooLong = "a".repeat(605);
        mvc.perform(post("/api/assistant/chat")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"question\":\"" + tooLong + "\"}"))
            .andExpect(status().isBadRequest());
    }

    @Test
    void suggestTitleEnforcesStaffRoles() throws Exception {
        String payload = "{\"title\":\"Giáo trình Trí tuệ nhân tạo\",\"authors\":\"Nguyễn Văn B\"}";

        mvc.perform(post("/api/assistant/suggest-title")
                .contentType(MediaType.APPLICATION_JSON).content(payload))
            .andExpect(status().isUnauthorized());

        String readerToken = login("sv005");
        mvc.perform(post("/api/assistant/suggest-title")
                .header("Authorization", "Bearer " + readerToken)
                .contentType(MediaType.APPLICATION_JSON).content(payload))
            .andExpect(status().isForbidden());

        String libToken = login("thuthu01");
        mvc.perform(post("/api/assistant/suggest-title")
                .header("Authorization", "Bearer " + libToken)
                .contentType(MediaType.APPLICATION_JSON).content(payload))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.docType").value("TEXTBOOK"))
            .andExpect(jsonPath("$.summary").isNotEmpty())
            .andExpect(jsonPath("$.keywords").isArray())
            .andExpect(jsonPath("$.shelfHint").isNotEmpty());
    }
}
