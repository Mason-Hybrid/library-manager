package vn.edu.library.modules.catalog.domain;

public enum DocType {
    TEXTBOOK("Giáo trình"), REFERENCE("Tham khảo");
    public final String label;
    DocType(String label) { this.label = label; }
}
