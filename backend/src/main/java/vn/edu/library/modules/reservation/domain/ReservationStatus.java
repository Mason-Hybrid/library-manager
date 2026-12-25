package vn.edu.library.modules.reservation.domain;

public enum ReservationStatus {
    RESERVED("Đang giữ chỗ"), FULFILLED("Đã nhận sách"), CANCELLED("Đã hủy"), EXPIRED("Hết hạn");
    public final String label;
    ReservationStatus(String label) { this.label = label; }
}
