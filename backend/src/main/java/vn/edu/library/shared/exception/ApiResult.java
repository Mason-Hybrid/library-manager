package vn.edu.library.shared.exception;

/** Kết quả trả về giao diện: mã thông báo (MSG xx) và nội dung. */
public record ApiResult(String code, String message, Object data) {
    public static ApiResult ok(int msg, java.util.Map<String, ?> args, Object data) {
        return new ApiResult(Messages.code(msg), Messages.text(msg, args), data);
    }
}
