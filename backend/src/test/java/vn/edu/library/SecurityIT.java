package vn.edu.library;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.Map;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.web.client.TestRestTemplate;
import org.springframework.http.*;

/** NFR-SEC-01: truy cập trái quyền bị từ chối; thao tác nhạy cảm có nhật ký. */
class SecurityIT extends AbstractIT {
    @Autowired TestRestTemplate http;

    private String login(String u) {
        var r = http.postForEntity("/api/auth/login", Map.of("username", u, "password", "matkhau123"), Map.class);
        assertThat(r.getStatusCode()).isEqualTo(HttpStatus.OK);
        return (String) r.getBody().get("token");
    }

    private HttpStatusCode get(String url, String token) {
        var h = new HttpHeaders();
        if (token != null) h.setBearerAuth(token);
        return http.exchange(url, HttpMethod.GET, new HttpEntity<>(h), String.class).getStatusCode();
    }

    @Test @DisplayName("Tra cứu không cần đăng nhập; chức năng khác cần đúng vai trò")
    void roles() {
        assertThat(get("/api/titles?q=kien", null)).isEqualTo(HttpStatus.OK);
        assertThat(get("/api/policies", null)).isEqualTo(HttpStatus.UNAUTHORIZED);
        String reader = login("sv001"), staff = login("thuthu01"), manager = login("quanly01");
        assertThat(get("/api/policies", reader)).isEqualTo(HttpStatus.FORBIDDEN);
        assertThat(get("/api/policies", staff)).isEqualTo(HttpStatus.FORBIDDEN);
        assertThat(get("/api/policies", manager)).isEqualTo(HttpStatus.OK);
        assertThat(get("/api/circulation/readers/SV001", reader)).isEqualTo(HttpStatus.FORBIDDEN);
        assertThat(get("/api/circulation/readers/SV001", staff)).isEqualTo(HttpStatus.OK);
        assertThat(get("/api/reservations/me", staff)).isEqualTo(HttpStatus.FORBIDDEN);
        assertThat(get("/api/reservations/me", reader)).isEqualTo(HttpStatus.OK);
    }

    @Test @DisplayName("Sai mật khẩu bị từ chối; mật khẩu chỉ lưu dạng băm; đăng nhập có nhật ký")
    void passwordsAndAudit() {
        var r = http.postForEntity("/api/auth/login", Map.of("username", "sv001", "password", "sai"), Map.class);
        assertThat(r.getStatusCode()).isEqualTo(HttpStatus.UNAUTHORIZED);
        login("sv001");
        assertThat(count("SELECT count(*) FROM user_account WHERE password_hash NOT LIKE '$2%'")).isZero();
        assertThat(count("SELECT count(*) FROM audit_log WHERE action IN ('LOGIN','LOGIN_FAILED')")).isEqualTo(2);
    }

    @Test @DisplayName("Đặt mượn qua API trả đúng MSG 09 rồi MSG 04")
    void placeViaApi() {
        String token = login("sv005");
        var h = new HttpHeaders();
        h.setBearerAuth(token);
        h.setContentType(MediaType.APPLICATION_JSON);
        var first = http.exchange("/api/reservations", HttpMethod.POST, new HttpEntity<>(Map.of("titleId", "T02"), h), Map.class);
        assertThat(first.getBody().get("code")).isEqualTo("MSG 09");
        assertThat((String) first.getBody().get("message")).contains("Quầy mượn trả tầng 2");
        var second = http.exchange("/api/reservations", HttpMethod.POST, new HttpEntity<>(Map.of("titleId", "T02"), h), Map.class);
        assertThat(second.getStatusCode()).isEqualTo(HttpStatus.CONFLICT);
        assertThat(second.getBody().get("code")).isEqualTo("MSG 04");
    }
}
