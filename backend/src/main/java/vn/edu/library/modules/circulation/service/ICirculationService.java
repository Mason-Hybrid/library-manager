package vn.edu.library.modules.circulation.service;

import java.util.List;
import vn.edu.library.modules.catalog.domain.CopyStatus;
import vn.edu.library.modules.reservation.service.IReservationService;

/** Giao diện dịch vụ công khai của thành phần Lưu hành (Bảng 3.14). */
public interface ICirculationService {
    record Quota(String docType, String label, int max, int remaining) {}
    record ReaderDesk(long readerId, String readerCode, String fullName, String groupLabel, String cardStatus,
                      String cardExpiry, List<Quota> quotas, List<IReservationService.Row> held) {}
    record ItemRef(long copyId, Long reservationId) {}
    record DeskItem(long copyId, String barcode, String titleId, String title, String docTypeLabel,
                    Long reservationId, String reservationCode, String expectedDue) {}
    record LoanLine(long loanId, String code, String barcode, String dueAt) {}
    record LoanRow(long loanId, String code, String titleId, String title, String barcode, String readerCode, String readerName,
                   String borrowedAt, String dueAt, String status, String statusLabel, boolean overdue, int policyVersion,
                   int renewCount, int maxRenewals) {}
    record ReconcileRow(String titleId, String title, int available, int reserved, int borrowed, int damaged, int lost,
                        int readOnly, int valid, int totalCopies, int mismatched, boolean ok) {}

    /** UC-04 bước 1–2: kiểm tra thẻ, hạn mức còn lại, phiếu đặt đang giữ chỗ (MSG 12, 13, 14). */
    ReaderDesk checkReader(String readerCode);
    /** UC-04 bước 3–4: kiểm tra một bản sách trước khi đưa vào danh sách chờ (MSG 15 – 19). */
    DeskItem validateItem(long readerId, List<ItemRef> currentItems, String barcode);
    /** UC-04 bước 3–4 kèm tên nhân viên để ghi lịch sử nếu tự động hết hạn phiếu đặt quá hạn. */
    DeskItem validateItem(long readerId, List<ItemRef> currentItems, String barcode, String performedBy);
    /** UC-04 bước 5–8: cả lượt là một giao dịch (MSG 20 – 23). */
    List<LoanLine> borrow(long readerId, List<ItemRef> items, String performedBy);
    /** UC-05: ghi nhận trả sách. */
    LoanLine returnCopy(String barcode, CopyStatus condition, String performedBy);
    /** UC-06: gia hạn theo quy định hiện hành. readerId khác null nghĩa là độc giả tự gia hạn phiếu của mình. */
    LoanLine renew(long loanId, Long readerId, String performedBy);

    List<LoanRow> loansOfReader(long readerId);
    List<LoanRow> activeLoans();
    List<ReconcileRow> reconcile();
}
