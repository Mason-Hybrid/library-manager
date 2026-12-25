package vn.edu.library.shared.exception;

import java.util.Map;

/** Từ chối đúng quy tắc nghiệp vụ. Ném ra trong giao dịch thì toàn bộ thay đổi bị hoàn tác. */
public class BusinessException extends RuntimeException {
    private final String code;

    public BusinessException(String code, String message) {
        super(message);
        this.code = code;
    }

    public static BusinessException msg(int n) {
        return msg(n, Map.of());
    }

    public static BusinessException msg(int n, Map<String, ?> args) {
        return new BusinessException(Messages.code(n), Messages.text(n, args));
    }

    public String getCode() {
        return code;
    }
}
