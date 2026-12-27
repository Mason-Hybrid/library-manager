package vn.edu.library;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.web.client.TestRestTemplate;
import org.springframework.http.*;

/** Kiểm thử API chi tiết bản sách, quy định công khai và UC-11 nhập dữ liệu CSV cũ. */
class ImportAndHoldingsIT extends AbstractIT {
    @Autowired TestRestTemplate http;

    private String login(String u) {
        var r = http.postForEntity("/api/auth/login", Map.of("username", u, "password", "matkhau123"), Map.class);
        assertThat(r.getStatusCode()).isEqualTo(HttpStatus.OK);
        return (String) r.getBody().get("token");
    }

    private HttpHeaders authHeaders(String token) {
        var h = new HttpHeaders();
        h.setContentType(MediaType.APPLICATION_JSON);
        if (token != null) h.setBearerAuth(token);
        return h;
    }

    @Test @DisplayName("UC-01 /api/titles/{id}/holdings trả đúng số bản và bỏ bản hư hỏng khỏi borrowableCount")
    void titleHoldingsAndPublicPolicies() {
        var t05 = http.getForEntity("/api/titles/T05/holdings", Map.class);
        assertThat(t05.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(t05.getBody().get("borrowableCount")).isEqualTo(2);
        assertThat(t05.getBody().get("availableCount")).isEqualTo(1);
        assertThat((List<?>) t05.getBody().get("copies")).hasSize(3);

        var t01 = http.getForEntity("/api/titles/T01/holdings", Map.class);
        assertThat(t01.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(t01.getBody().get("borrowableCount")).isEqualTo(1);

        var missing = http.getForEntity("/api/titles/T999/holdings", Map.class);
        assertThat(missing.getStatusCode()).isEqualTo(HttpStatus.CONFLICT);
        assertThat(missing.getBody().get("code")).isEqualTo("MSG 01");

        var rules = http.getForEntity("/api/policies/public", Map.class);
        assertThat(rules.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat((List<?>) rules.getBody().get("current")).hasSize(4);
    }

    @Test @DisplayName("UC-11 Chỉ Quản trị hệ thống truy cập được API nhập dữ liệu cũ")
    void importRbac() {
        assertThat(http.getForEntity("/api/admin/import/logs", String.class).getStatusCode()).isEqualTo(HttpStatus.UNAUTHORIZED);
        for (String user : List.of("sv001", "thuthu01", "quanly01")) {
            var res = http.exchange("/api/admin/import/logs", HttpMethod.GET,
                    new HttpEntity<>(authHeaders(login(user))), String.class);
            assertThat(res.getStatusCode()).isEqualTo(HttpStatus.FORBIDDEN);
        }
        var ok = http.exchange("/api/admin/import/logs", HttpMethod.GET,
                new HttpEntity<>(authHeaders(login("quantri01"))), String.class);
        assertThat(ok.getStatusCode()).isEqualTo(HttpStatus.OK);
    }

    @Test @DisplayName("UC-11 Kiểm tra 6 tiêu chí, từ chối khi có lỗi, nạp một phần khi skipInvalid=true và ghi nhật ký")
    void importValidateCommitAndAppendOnly() {
        var h = authHeaders(login("quantri01"));
        String errorCsv = String.join("\n",
                "titleId,isbn,title,authors,publisher,publishYear,docType,active",
                "T14,978-604-1482,\"Học máy ứng dụng\",\"Nguyễn Hải Đăng\",\"NXB Đại học\",2024,REFERENCE,true",
                "T01,978-604-1001,\"Trùng mã hiện có\",\"Nguyễn Văn Hùng\",\"NXB Đại học\",2019,TEXTBOOK,true",
                "T15,978-604-1520,\"\",\"Trần Ngọc Minh\",\"NXB Đại học\",2025,TEXTBOOK,true",
                "T16,978-604-1568,\"Lập trình di động\",\"Phạm Hoàng Long\",\"NXB Đại học\",20999,UNKNOWN,true",
                "T14,978-604-1489,\"Trùng mã trong tệp\",\"Lê Thu Hà\",\"NXB Đại học\",2023,REFERENCE,true"
        );

        var val = http.exchange("/api/admin/import/validate", HttpMethod.POST,
                new HttpEntity<>(Map.of("dataset", "TITLES", "fileName", "loi.csv", "csvText", errorCsv), h), Map.class);
        assertThat(val.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(val.getBody().get("validCount")).isEqualTo(1);
        assertThat(val.getBody().get("errorCount")).isEqualTo(4);

        var rejected = http.exchange("/api/admin/import/commit", HttpMethod.POST,
                new HttpEntity<>(Map.of("dataset", "TITLES", "fileName", "loi.csv", "csvText", errorCsv, "skipInvalid", false), h), Map.class);
        assertThat(rejected.getStatusCode()).isEqualTo(HttpStatus.CONFLICT);
        assertThat(rejected.getBody().get("code")).isEqualTo("VALIDATION_FAILED");

        var committed = http.exchange("/api/admin/import/commit", HttpMethod.POST,
                new HttpEntity<>(Map.of("dataset", "TITLES", "fileName", "loi.csv", "csvText", errorCsv, "skipInvalid", true), h), Map.class);
        assertThat(committed.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(committed.getBody().get("importedCount")).isEqualTo(1);
        assertThat(committed.getBody().get("skippedCount")).isEqualTo(4);
        assertThat(count("SELECT count(*) FROM book_title WHERE title_id='T14'")).isEqualTo(1);
        assertThat(count("SELECT count(*) FROM audit_log WHERE action='IMPORT_DATA:TITLES'")).isEqualTo(1);

        assertThatThrownBy(() -> jdbc.update("DELETE FROM import_log")).hasMessageContaining("chỉ cho phép thêm mới");
        assertThatThrownBy(() -> jdbc.update("UPDATE import_log SET file_name='x'")).hasMessageContaining("chỉ cho phép thêm mới");

        String copyErrorCsv = String.join("\n",
                "barcode,titleId,locationId,usageMode,status",
                "bad!,T01,L1,BORROWABLE,AVAILABLE",
                "BS1401,T14,L3,BORROWABLE,AVAILABLE"
        );
        var copyVal = http.exchange("/api/admin/import/validate", HttpMethod.POST,
                new HttpEntity<>(Map.of("dataset", "COPIES", "fileName", "copies.csv", "csvText", copyErrorCsv), h), Map.class);
        assertThat(copyVal.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(copyVal.getBody().get("validCount")).isEqualTo(1);
        assertThat(copyVal.getBody().get("errorCount")).isEqualTo(1);
    }
}
