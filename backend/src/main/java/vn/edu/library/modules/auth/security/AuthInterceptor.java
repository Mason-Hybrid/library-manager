package vn.edu.library.modules.auth.security;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.util.Arrays;
import org.springframework.stereotype.Component;
import org.springframework.web.method.HandlerMethod;
import org.springframework.web.servlet.HandlerInterceptor;
import vn.edu.library.modules.auth.service.IAuthService;
import vn.edu.library.shared.exception.BusinessException;

/** Lớp lọc xác thực: đọc phiên từ tiêu đề Authorization và kiểm tra vai trò (NFR-SEC-01). */
@Component
public class AuthInterceptor implements HandlerInterceptor {
    private final IAuthService auth;

    public AuthInterceptor(IAuthService auth) { this.auth = auth; }

    @Override
    public boolean preHandle(HttpServletRequest req, HttpServletResponse res, Object handler) {
        String h = req.getHeader("Authorization");
        String token = h != null && h.startsWith("Bearer ") ? h.substring(7) : null;
        auth.authorize(token).ifPresent(p -> req.setAttribute(CurrentUser.ATTR, p));
        if (!(handler instanceof HandlerMethod hm)) return true;
        RequireRole need = hm.getMethodAnnotation(RequireRole.class);
        if (need == null) need = hm.getBeanType().getAnnotation(RequireRole.class);
        if (need == null) return true;
        var p = CurrentUser.of(req);
        if (p == null) throw new BusinessException("UNAUTHORIZED", "Vui lòng đăng nhập để tiếp tục.");
        if (Arrays.stream(need.value()).noneMatch(r -> r == p.role()))
            throw new BusinessException("FORBIDDEN", "Tài khoản hiện tại không có quyền dùng chức năng này.");
        return true;
    }
}
