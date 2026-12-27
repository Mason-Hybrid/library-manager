package vn.edu.library;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.List;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import vn.edu.library.modules.catalog.domain.CopyStatus;
import vn.edu.library.modules.catalog.domain.DocType;
import vn.edu.library.modules.catalog.service.ICatalogService;
import vn.edu.library.modules.circulation.service.ICirculationService;
import vn.edu.library.modules.circulation.service.ICirculationService.ItemRef;
import vn.edu.library.modules.policy.service.IBorrowingPolicyService;
import vn.edu.library.modules.reader.domain.ReaderGroup;
import vn.edu.library.modules.reservation.service.IReservationService;
import vn.edu.library.shared.common.Codes;
import vn.edu.library.shared.exception.BusinessException;

/** Ca kiểm thử chức năng TC-01 đến TC-16 (Bảng 5.2). */
class FunctionalTestCasesIT extends AbstractIT {
    @Autowired ICatalogService catalog;
    @Autowired IReservationService reservations;
    @Autowired ICirculationService circulation;
    @Autowired IBorrowingPolicyService policy;

    private static void assertMsg(Runnable r, String code) {
        assertThatThrownBy(r::run).isInstanceOf(BusinessException.class)
                .satisfies(e -> assertThat(((BusinessException) e).getCode()).isEqualTo(code));
    }

    private int history() { return count("SELECT count(*) FROM transaction_history"); }

    private ItemRef item(String readerCode, List<ItemRef> current, String barcode) {
        var d = circulation.validateItem(readerId(readerCode), current, barcode);
        return new ItemRef(d.copyId(), d.reservationId());
    }

    @Test @DisplayName("TC-01 Tra cứu \"kien truc\" (không dấu)")
    void tc01() {
        var r = catalog.searchTitles("kien truc", null);
        assertThat(r).hasSize(1);
        assertThat(r.get(0).title().title()).isEqualTo("Kiến trúc và thiết kế phần mềm");
        assertThat(r.get(0).availableCount()).isEqualTo(1);
        assertThat(r.get(0).locations().get(0)).contains("GT-A01");
        assertThat(catalog.searchTitles("đặng thị", null)).extracting(s -> s.title().titleId()).containsExactly("T04");
        assertThat(catalog.searchTitles("dang thi", null)).extracting(s -> s.title().titleId()).containsExactly("T04");
    }

    @Test @DisplayName("TC-02 Đặt mượn khi còn bản, đủ điều kiện")
    void tc02() {
        int h = history();
        var r = reservations.place(readerId("SV005"), "T02", "sv005");
        assertThat(r.code()).startsWith("PD");
        assertThat(count("SELECT count(*) FROM book_copy WHERE title_id='T02' AND status='RESERVED'")).isEqualTo(2);
        assertThat(count("SELECT count(*) FROM reservation WHERE reader_id=? AND status='RESERVED'", readerId("SV005"))).isEqualTo(1);
        assertThat(history()).isEqualTo(h + 1);
    }

    @Test @DisplayName("TC-03 Đặt mượn khi thẻ bị khóa: MSG 03, dữ liệu không đổi")
    void tc03() {
        int h = history(), res = count("SELECT count(*) FROM reservation");
        assertMsg(() -> reservations.place(readerId("SV002"), "T02", "sv002"), "MSG 03");
        assertThat(history()).isEqualTo(h);
        assertThat(count("SELECT count(*) FROM reservation")).isEqualTo(res);
        assertThat(count("SELECT count(*) FROM book_copy WHERE title_id='T02' AND status='AVAILABLE'")).isEqualTo(3);
    }

    @Test @DisplayName("TC-04 Đặt mượn khi đang giữ một bản của cùng đầu sách: MSG 04")
    void tc04() { assertMsg(() -> reservations.place(readerId("SV001"), "T02", "sv001"), "MSG 04"); }

    @Test @DisplayName("TC-05 Đặt mượn khi đã đạt hạn mức: MSG 06")
    void tc05() { assertMsg(() -> reservations.place(readerId("SV004"), "T13", "sv004"), "MSG 06"); }

    @Test @DisplayName("TC-06 Đặt mượn khi đầu sách hết bản cho mượn về: MSG 07")
    void tc06() { assertMsg(() -> reservations.place(readerId("SV005"), "T04", "sv005"), "MSG 07"); }

    @Test @DisplayName("TC-07 Hủy phiếu đang giữ chỗ; bấm hủy lần hai")
    void tc07() {
        long id = jdbc.queryForObject("SELECT reservation_id FROM reservation", Long.class);
        reservations.cancel(readerId("SV001"), id, "sv001");
        assertThat(copyStatus("BS0201")).isEqualTo("AVAILABLE");
        assertMsg(() -> reservations.cancel(readerId("SV001"), id, "sv001"), "MSG 11");
    }

    @Test @DisplayName("TC-08 Phiếu quá thời hạn giữ sách, Bộ lập lịch chạy")
    void tc08() {
        jdbc.update("UPDATE reservation SET expires_at = now() - interval '1 minute'");
        int h = history();
        assertThat(reservations.expireOverdueHolds()).isEqualTo(1);
        assertThat(jdbc.queryForObject("SELECT status FROM reservation", String.class)).isEqualTo("EXPIRED");
        assertThat(copyStatus("BS0201")).isEqualTo("AVAILABLE");
        assertThat(history()).isEqualTo(h + 1);
    }

    @Test @DisplayName("TC-09 Lập phiếu với mã độc giả không tồn tại: MSG 12")
    void tc09() { assertMsg(() -> circulation.checkReader("SV999"), "MSG 12"); }

    @Test @DisplayName("TC-10 Thêm bản chỉ đọc tại chỗ: MSG 16")
    void tc10() { assertMsg(() -> item("SV005", List.of(), "BS0102"), "MSG 16"); }

    @Test @DisplayName("TC-11 Thêm bản vượt hạn mức: MSG 19")
    void tc11() { assertMsg(() -> item("SV004", List.of(), "BS1301"), "MSG 19"); }

    @Test @DisplayName("TC-12 Xác nhận khi danh sách trống: MSG 20")
    void tc12() { assertMsg(() -> circulation.borrow(readerId("SV005"), List.of(), "thuthu01"), "MSG 20"); }

    @Test @DisplayName("TC-13 Lập phiếu cho bản vừa bị đặt trực tuyến: MSG 21, không bản nào đổi trạng thái")
    void tc13() {
        var items = new ArrayList<ItemRef>();
        items.add(item("SV005", items, "BS0202"));
        items.add(item("SV005", items, "BS0101"));
        reservations.place(readerId("SV001"), "T01", "sv001");      // bản BS0101 vừa bị đặt trực tuyến
        int loans = count("SELECT count(*) FROM loan_transaction");
        assertMsg(() -> circulation.borrow(readerId("SV005"), items, "thuthu01"), "MSG 21");
        assertThat(copyStatus("BS0202")).isEqualTo("AVAILABLE");
        assertThat(copyStatus("BS0101")).isEqualTo("RESERVED");
        assertThat(count("SELECT count(*) FROM loan_transaction")).isEqualTo(loans);
    }

    @Test @DisplayName("TC-14 Lập phiếu từ phiếu đặt của chính độc giả: MSG 23")
    void tc14() {
        var it = item("SV001", List.of(), "BS0201");
        assertThat(it.reservationId()).isNotNull();
        var lines = circulation.borrow(readerId("SV001"), List.of(it), "thuthu01");
        assertThat(lines).hasSize(1);
        assertThat(copyStatus("BS0201")).isEqualTo("BORROWED");
        assertThat(jdbc.queryForObject("SELECT status FROM reservation", String.class)).isEqualTo("FULFILLED");
    }

    @Test @DisplayName("TC-15 Trả sách với tình trạng hư hỏng")
    void tc15() {
        int h = history();
        circulation.returnCopy("BS0301", CopyStatus.DAMAGED, "thuthu01");
        assertThat(jdbc.queryForObject("SELECT status FROM loan_transaction WHERE copy_id = ?", String.class, copyId("BS0301")))
                .isEqualTo("RETURNED");
        assertThat(copyStatus("BS0301")).isEqualTo("DAMAGED");
        assertThat(history()).isEqualTo(h + 1);
    }

    @Test @DisplayName("TC-16 Đổi quy định, sau đó lập phiếu mới")
    void tc16() {
        long oldPolicy = jdbc.queryForObject("SELECT policy_id FROM loan_transaction WHERE copy_id = ?", Long.class, copyId("BS0301"));
        var p = policy.updatePolicy(new IBorrowingPolicyService.PolicyChange(ReaderGroup.STUDENT, DocType.TEXTBOOK, 10, 90, 1, 30, 24,
                LocalDate.now(Codes.ZONE).atStartOfDay(Codes.ZONE).toOffsetDateTime()), 0L, "quanly01", "127.0.0.1");
        assertThat(p.version()).isEqualTo(2);
        var it = item("SV005", List.of(), "BS0601");
        circulation.borrow(readerId("SV005"), List.of(it), "thuthu01");
        var newLoan = jdbc.queryForMap("SELECT policy_id, borrowed_at, due_at FROM loan_transaction WHERE copy_id = ?", copyId("BS0601"));
        assertThat(((Number) newLoan.get("policy_id")).longValue()).isEqualTo(p.policyId());
        assertThat(jdbc.queryForObject("SELECT policy_id FROM loan_transaction WHERE copy_id = ?", Long.class, copyId("BS0301")))
                .isEqualTo(oldPolicy);
        assertThat(jdbc.queryForObject("SELECT extract(day FROM due_at - borrowed_at)::int FROM loan_transaction WHERE copy_id = ?",
                Integer.class, copyId("BS0601"))).isEqualTo(90);
    }

    @Test @DisplayName("Lịch sử chỉ thêm: cơ sở dữ liệu từ chối sửa, xóa")
    void historyAppendOnly() {
        assertThatThrownBy(() -> jdbc.update("DELETE FROM transaction_history")).hasMessageContaining("chỉ cho phép thêm mới");
        assertThatThrownBy(() -> jdbc.update("UPDATE transaction_history SET detail = 'x'")).hasMessageContaining("chỉ cho phép thêm mới");
    }

    @Test @DisplayName("Chỉ mục duy nhất có điều kiện chặn phiếu đặt thứ hai cho cùng bản sách")
    void partialUniqueIndex() {
        assertThatThrownBy(() -> jdbc.update("""
                INSERT INTO reservation(reader_id, copy_id, reserved_at, expires_at, status)
                VALUES (?, ?, now(), now() + interval '1 day', 'RESERVED')""", readerId("SV005"), copyId("BS0201")))
                .hasMessageContaining("ux_reservation_active_copy");
    }

    @Test @DisplayName("Thứ tự đối soát sau giao dịch mẫu đều khớp")
    void reconcileOk() {
        reservations.place(readerId("SV005"), "T02", "sv005");
        assertThat(circulation.reconcile()).allMatch(ICirculationService.ReconcileRow::ok);
        assertThat(circulation.reconcile()).anyMatch(r -> r.titleId().equals("T07") && r.readOnly() == 2);
        assertThat(OffsetDateTime.now()).isNotNull();
    }

    @Test @DisplayName("UC-01 Ký tự đặc biệt % trong từ khóa được escape")
    void searchEscapesWildcard() {
        assertThat(catalog.searchTitles("%", null)).isEmpty();
    }

    @Test @DisplayName("UC-07 Kiểm tra MSG 01, MSG 02, MSG 05")
    void reservationExtraMsgs() {
        assertMsg(() -> reservations.place(readerId("SV005"), "T999", "sv005"), "MSG 01");
        assertMsg(() -> reservations.place(readerId("SV005"), "T07", "sv005"), "MSG 02");
        assertMsg(() -> reservations.place(readerId("SV003"), "T02", "sv003"), "MSG 05");
    }

    @Test @DisplayName("UC-04 Phiếu đặt hết hạn tại quầy: tự chuyển EXPIRED, trả bản AVAILABLE, ghi lịch sử và báo MSG 17")
    void expiredHoldAtCounter() {
        jdbc.update("UPDATE reservation SET expires_at = now() - interval '5 minutes'");
        int h = history();
        assertMsg(() -> circulation.validateItem(readerId("SV001"), List.of(), "BS0201", "thuthu01"), "MSG 17");
        assertThat(jdbc.queryForObject("SELECT status FROM reservation", String.class)).isEqualTo("EXPIRED");
        assertThat(copyStatus("BS0201")).isEqualTo("AVAILABLE");
        assertThat(history()).isEqualTo(h + 1);
    }

    @Test @DisplayName("UC-07 Phiếu quá expires_at chưa được quét không chặn đặt lại hoặc gia hạn")
    void expiredHoldDoesNotBlockBeforeScheduler() {
        jdbc.update("UPDATE reservation SET expires_at = now() - interval '5 minutes'");
        assertThat(reservations.hasActiveOfTitle(readerId("SV001"), "T02", null)).isFalse();
        assertThat(reservations.titleHasActiveReservation("T02")).isFalse();
    }
}
