package vn.edu.library.modules.reservation.service;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import vn.edu.library.modules.catalog.domain.DocType;
import vn.edu.library.modules.reservation.domain.Reservation;

/** Giao diện dịch vụ công khai của thành phần Đặt mượn (Bảng 3.14). */
public interface IReservationService {
    /** Thông tin hiển thị trước khi xác nhận (UC-07 BR 01). */
    record Preview(String titleId, String title, String authors, String docType, String pickupCounter, int holdHours, int policyVersion) {}
    record PlaceResult(long reservationId, String code, String pickupCounter, String holdUntil) {}
    record Row(long reservationId, String code, String titleId, String title, long copyId, String barcode,
               String reservedAt, String expiresAt, String status, String statusLabel) {}

    Preview preview(long readerId, String titleId);
    PlaceResult place(long readerId, String titleId, String performedBy);
    void cancel(long readerId, long reservationId, String performedBy);
    /** Bộ lập lịch gọi mỗi 15 phút; trả số phiếu đã chuyển sang Hết hạn. */
    int expireOverdueHolds();
    /** Hết hạn ngay một phiếu đặt quá thời hạn giữ sách (dùng khi phát hiện ở quầy, UC-04 AF1/BR 02). */
    boolean expireHoldIfOverdue(long reservationId, String performedBy);

    /** Gọi từ Lưu hành trong cùng giao dịch lập phiếu: khóa phiếu đặt để kiểm tra lại (UC-04 BR 05). */
    Optional<Reservation> lockForUpdate(long reservationId);
    /** Phiếu đặt sang Đã nhận sách, trong giao dịch lập phiếu mượn (UC-04 BR 07). */
    void fulfill(long reservationId);

    List<Row> listByReader(long readerId);
    List<Row> activeByReader(long readerId);
    Optional<Reservation> findActiveByCopy(long copyId);
    int countActive(long readerId, DocType docType, Collection<Long> excludeIds);
    boolean hasActiveOfTitle(long readerId, String titleId, Long excludeId);
    /** Đầu sách đang có phiếu đặt còn hiệu lực của bất kỳ độc giả nào (dùng khi gia hạn, UC-06). */
    boolean titleHasActiveReservation(String titleId);
}
