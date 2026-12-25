package vn.edu.library.modules.reader.domain;

public enum ReaderGroup {
    STUDENT("Sinh viên"), LECTURER("Giảng viên");
    public final String label;
    ReaderGroup(String label) { this.label = label; }
}
