package vn.edu.library.shared.exception;

/** Ngoại lệ khi thiếu cấu hình bắt buộc (ví dụ chưa có quy định mượn trả có hiệu lực). */
public class ConfigurationMissingException extends RuntimeException {
    public ConfigurationMissingException(String message) {
        super(message);
    }
}
