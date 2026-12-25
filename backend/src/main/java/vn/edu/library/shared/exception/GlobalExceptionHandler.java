package vn.edu.library.shared.exception;

import jakarta.servlet.http.HttpServletRequest;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataAccessException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

@RestControllerAdvice
public class GlobalExceptionHandler {
    private static final Logger log = LoggerFactory.getLogger(GlobalExceptionHandler.class);

    @ExceptionHandler(BusinessException.class)
    public ResponseEntity<ApiResult> business(BusinessException e) {
        HttpStatus status = switch (e.getCode()) {
            case "UNAUTHORIZED" -> HttpStatus.UNAUTHORIZED;
            case "FORBIDDEN" -> HttpStatus.FORBIDDEN;
            default -> HttpStatus.CONFLICT;
        };
        return ResponseEntity.status(status).body(new ApiResult(e.getCode(), e.getMessage(), null));
    }

    /**
     * Quá thời gian chờ khóa, xung đột hoặc mất kết nối trước khi lưu xong (UC-07 BR 05, UC-04 BR 06).
     * Giao dịch đã bị hoàn tác; ghi lỗi kỹ thuật và trả MSG 08 hoặc MSG 22.
     */
    @ExceptionHandler(DataAccessException.class)
    public ResponseEntity<ApiResult> dataAccess(DataAccessException e, HttpServletRequest req) {
        log.error("Lỗi kỹ thuật khi xử lý {} {}", req.getMethod(), req.getRequestURI(), e);
        int msg = req.getRequestURI().startsWith("/api/circulation") ? 22 : 8;
        return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE)
                .body(new ApiResult(Messages.code(msg), Messages.text(msg, java.util.Map.of()), null));
    }
}
