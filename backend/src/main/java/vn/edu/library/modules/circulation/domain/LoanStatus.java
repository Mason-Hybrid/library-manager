package vn.edu.library.modules.circulation.domain;

public enum LoanStatus {
    ON_LOAN("Đang mượn"), RETURNED("Đã trả"), OVERDUE("Quá hạn");
    public final String label;
    LoanStatus(String label) { this.label = label; }
}
