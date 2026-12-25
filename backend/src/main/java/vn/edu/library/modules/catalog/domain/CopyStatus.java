package vn.edu.library.modules.catalog.domain;

/** Trạng thái bản sách (Bảng 1.4, Bảng 3.13). */
public enum CopyStatus {
    AVAILABLE("Sẵn sàng"), RESERVED("Đang giữ chỗ"), BORROWED("Đang mượn"), DAMAGED("Hư hỏng"), LOST("Mất");
    public final String label;
    CopyStatus(String label) { this.label = label; }
}
