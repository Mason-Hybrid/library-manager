package vn.edu.library;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.web.client.TestRestTemplate;
import org.springframework.http.*;
import vn.edu.library.modules.auth.domain.Principal;
import vn.edu.library.modules.auth.domain.Role;
import vn.edu.library.modules.auth.service.IAuthService;
import vn.edu.library.modules.catalog.domain.*;
import vn.edu.library.modules.catalog.service.ICatalogService;
import vn.edu.library.modules.circulation.service.ICirculationService;
import vn.edu.library.modules.circulation.service.ICirculationService.ItemRef;
import vn.edu.library.modules.reader.domain.*;
import vn.edu.library.modules.reader.service.IReaderService;
import vn.edu.library.modules.reservation.service.IReservationService;
import vn.edu.library.shared.common.Actor;
import vn.edu.library.shared.exception.BusinessException;

/** UC-06 gia hạn, UC-02 quản lý sách, UC-03 quản lý độc giả, UC-12 tài khoản. */
class ManagementFeaturesIT extends AbstractIT {
    @Autowired ICirculationService circulation;
    @Autowired IReservationService reservations;
    @Autowired ICatalogService catalog;
    @Autowired IReaderService readers;
    @Autowired IAuthService auth;
    @Autowired TestRestTemplate http;

    static final Actor STAFF = new Actor(0, "thuthu01", "127.0.0.1");

    private static void assertCode(Runnable r, String code) {
        assertThatThrownBy(r::run).isInstanceOf(BusinessException.class)
                .satisfies(e -> assertThat(((BusinessException) e).getCode()).isEqualTo(code));
    }

    private long loanOf(String barcode) {
        return jdbc.queryForObject("SELECT loan_id FROM loan_transaction WHERE status='ON_LOAN' AND copy_id=?", Long.class, copyId(barcode));
    }

    @Test @DisplayName("UC-06 Độc giả tự gia hạn: thêm 30 ngày, lần hai bị chặn vì quá số lần tối đa")
    void renewOnline() {
        long id = loanOf("BS0402");
        int before = count("SELECT extract(day FROM due_at - borrowed_at)::int FROM loan_transaction WHERE loan_id=?", id);
        circulation.renew(id, readerId("SV004"), "sv004");
        assertThat(count("SELECT extract(day FROM due_at - borrowed_at)::int FROM loan_transaction WHERE loan_id=?", id)).isEqualTo(before + 30);
        assertThat(count("SELECT count(*) FROM transaction_history WHERE event_type='RENEW'")).isEqualTo(1);
        assertCode(() -> circulation.renew(id, readerId("SV004"), "sv004"), "RENEW_LIMIT");
    }

    @Test @DisplayName("UC-06 Không gia hạn phiếu của người khác; không gia hạn khi đầu sách đang có phiếu đặt")
    void renewRules() {
        assertCode(() -> circulation.renew(loanOf("BS0402"), readerId("SV005"), "sv005"), "FORBIDDEN");
        var it = circulation.validateItem(readerId("SV005"), List.of(), "BS0202");
        circulation.borrow(readerId("SV005"), List.of(new ItemRef(it.copyId(), null)), "thuthu01");
        assertCode(() -> circulation.renew(loanOf("BS0202"), null, "thuthu01"), "RENEW_RESERVED");   // SV001 đang giữ phiếu đặt Cơ sở dữ liệu
        assertCode(() -> circulation.renew(loanOf("BS0301"), readerId("SV003"), "sv003"), "RENEW_OVERDUE"); // phiếu quá hạn
    }

    @Test @DisplayName("UC-02 Thêm đầu sách, thêm bản sách; trùng mã bị từ chối; bản đang mượn không đổi trạng thái được")
    void manageCatalog() {
        catalog.saveTitle(new BookTitle("T20", "978-604-9999", "Kiến trúc vi dịch vụ", "Tác giả mẫu", "NXB mẫu", 2025, DocType.REFERENCE, true), true, STAFF);
        var c = catalog.addCopy("T20", "bs2001", "L3", UsageMode.BORROWABLE, STAFF);
        assertThat(c.barcode()).isEqualTo("BS2001");
        assertThat(catalog.searchTitles("vi dich vu", null)).hasSize(1);
        assertCode(() -> catalog.addCopy("T20", "BS2001", "L3", UsageMode.BORROWABLE, STAFF), "DUPLICATE");
        assertCode(() -> catalog.manageCopy(copyId("BS0301"), "L1", UsageMode.BORROWABLE, CopyStatus.AVAILABLE, STAFF), "IN_USE");
        catalog.manageCopy(copyId("BS0302"), "L2", UsageMode.BORROWABLE, CopyStatus.LOST, STAFF);
        assertThat(copyStatus("BS0302")).isEqualTo("LOST");
        assertCode(() -> catalog.saveTitle(new BookTitle("T03", "978-604-1075", "Lập trình hướng đối tượng với Java", "Lê Quang Vinh", "NXB mẫu", 2021, DocType.TEXTBOOK, false), false, STAFF), "IN_USE");
        assertThat(count("SELECT count(*) FROM audit_log WHERE action LIKE 'CREATE_%' OR action LIKE 'UPDATE_COPY%'")).isEqualTo(3);
    }

    @Test @DisplayName("UC-03 Thêm độc giả, trùng mã bị từ chối; khóa thẻ thì đặt mượn nhận MSG 03")
    void manageReaders() {
        var r = readers.create(new Reader(0, "sv100", "Ngô Bảo Ngọc", "sv100@example.edu.vn", ReaderGroup.STUDENT, CardStatus.ACTIVE,
                LocalDate.now().plusYears(1)), STAFF);
        assertThat(r.readerCode()).isEqualTo("SV100");
        assertCode(() -> readers.create(new Reader(0, "SV100", "Trùng", null, ReaderGroup.STUDENT, CardStatus.ACTIVE, LocalDate.now()), STAFF), "DUPLICATE");
        readers.update(new Reader(r.readerId(), null, "Ngô Bảo Ngọc", null, ReaderGroup.STUDENT, CardStatus.LOCKED, LocalDate.now().plusYears(1)), STAFF);
        assertCode(() -> reservations.place(r.readerId(), "T02", "sv100"), "MSG 03");
    }

    @Test @DisplayName("UC-12 Quản trị tạo tài khoản, khóa tài khoản thì không đăng nhập được")
    void manageAccounts() {
        var admin = new Principal(jdbc.queryForObject("SELECT account_id FROM user_account WHERE username='quantri01'", Long.class),
                "quantri01", Role.ADMIN, null, "Quản trị");
        var a = auth.createAccount("thuthu02", "matkhau456", Role.LIBRARIAN, null, "Nhân viên mới", admin, "127.0.0.1");
        assertThat(http.postForEntity("/api/auth/login", Map.of("username", "thuthu02", "password", "matkhau456"), Map.class).getStatusCode())
                .isEqualTo(HttpStatus.OK);
        auth.setActive(a.accountId(), false, admin, "127.0.0.1");
        assertThat(http.postForEntity("/api/auth/login", Map.of("username", "thuthu02", "password", "matkhau456"), Map.class).getStatusCode())
                .isEqualTo(HttpStatus.UNAUTHORIZED);
        assertCode(() -> auth.createAccount("ab", "123", Role.LIBRARIAN, null, null, admin, "x"), "INVALID");
        assertCode(() -> auth.setActive(admin.accountId(), false, admin, "x"), "INVALID");
        assertCode(() -> auth.createAccount("sv001_dup", "matkhau456", Role.READER, readerId("SV001"), "Trùng độc giả", admin, "127.0.0.1"), "DUPLICATE");
    }

    @Test @DisplayName("UC-12 Chỉ Quản trị vào được trang tài khoản và nhật ký kiểm toán")
    void adminOnly() {
        String t = (String) http.postForEntity("/api/auth/login", Map.of("username", "quanly01", "password", "matkhau123"), Map.class)
                .getBody().get("token");
        var h = new HttpHeaders();
        h.setBearerAuth(t);
        assertThat(http.exchange("/api/admin/accounts", HttpMethod.GET, new HttpEntity<>(h), String.class).getStatusCode()).isEqualTo(HttpStatus.FORBIDDEN);
        String a = (String) http.postForEntity("/api/auth/login", Map.of("username", "quantri01", "password", "matkhau123"), Map.class)
                .getBody().get("token");
        h.setBearerAuth(a);
        assertThat(http.exchange("/api/admin/accounts", HttpMethod.GET, new HttpEntity<>(h), String.class).getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(http.exchange("/api/history/audit", HttpMethod.GET, new HttpEntity<>(h), String.class).getStatusCode()).isEqualTo(HttpStatus.OK);
    }
}
