package vn.edu.library.modules.migration.domain;

/** Loại dữ liệu hỗ trợ nhập từ tệp CSV cũ (UC-11). */
public enum ImportDataset {
    TITLES("đầu sách"),
    COPIES("bản sách"),
    READERS("độc giả");

    public final String label;

    ImportDataset(String label) {
        this.label = label;
    }
}
