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
            case "BAD_REQUEST" -> HttpStatus.BAD_REQUEST;
            default -> HttpStatus.CONFLICT;
        };
        return ResponseEntity.status(status).body(new ApiResult(e.getCode(), e.getMessage(), null));
    }

    /** Thiếu cấu hình quy định mượn trả đang có hiệu lực (UC-07 BR 05 / EF5, UC-04 BR 06 / EF7). */
    @ExceptionHandler(ConfigurationMissingException.class)
    public ResponseEntity<ApiResult> configMissing(ConfigurationMissingException e, HttpServletRequest req) {
        log.error("Thiếu cấu hình khi xử lý {} {}", req.getMethod(), req.getRequestURI(), e);
        String uri = req.getRequestURI();
        if (uri.startsWith("/api/circulation")) {
            return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE)
                    .body(new ApiResult(Messages.code(22), Messages.text(22, java.util.Map.of()), null));
        }
        if (uri.startsWith("/api/reservations")) {
            return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE)
                    .body(new ApiResult(Messages.code(8), Messages.text(8, java.util.Map.of()), null));
        }
        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                .body(new ApiResult("CONFIG_MISSING", e.getMessage(), null));
    }

    /**
     * Quá thời gian chờ khóa, xung đột hoặc mất kết nối trước khi lưu xong (UC-07 BR 05, UC-04 BR 06).
     * Giao dịch đã bị hoàn tác; ghi lỗi kỹ thuật và trả MSG 08 hoặc MSG 22 đúng luồng nghiệp vụ.
     */
    @ExceptionHandler(DataAccessException.class)
    public ResponseEntity<ApiResult> dataAccess(DataAccessException e, HttpServletRequest req) {
        log.error("Lỗi kỹ thuật khi xử lý {} {}", req.getMethod(), req.getRequestURI(), e);
        String uri = req.getRequestURI();
        if (uri.startsWith("/api/circulation")) {
            return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE)
                    .body(new ApiResult(Messages.code(22), Messages.text(22, java.util.Map.of()), null));
        }
        if (uri.startsWith("/api/reservations")) {
            return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE)
                    .body(new ApiResult(Messages.code(8), Messages.text(8, java.util.Map.of()), null));
        }
        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                .body(new ApiResult("SYSTEM_ERROR", "Không thể xử lý dữ liệu do sự cố hệ thống. Vui lòng thử lại sau.", null));
    }
}
