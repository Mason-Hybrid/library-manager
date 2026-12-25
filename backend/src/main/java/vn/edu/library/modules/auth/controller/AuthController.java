package vn.edu.library.modules.auth.controller;

import jakarta.servlet.http.HttpServletRequest;
import org.springframework.web.bind.annotation.*;
import vn.edu.library.modules.auth.domain.Principal;
import vn.edu.library.modules.auth.security.CurrentUser;
import vn.edu.library.modules.auth.service.IAuthService;
import vn.edu.library.shared.exception.BusinessException;

/** UC-10: Đăng nhập, đăng xuất. */
@RestController
@RequestMapping("/api/auth")
class AuthController {
    record LoginRequest(String username, String password) {}

    private final IAuthService auth;

    AuthController(IAuthService auth) { this.auth = auth; }

    @PostMapping("/login")
    IAuthService.LoginResult login(@RequestBody LoginRequest body, HttpServletRequest req) {
        return auth.authenticate(body.username(), body.password(), req.getRemoteAddr());
    }

    @PostMapping("/logout")
    void logout(@RequestHeader(value = "Authorization", required = false) String h, HttpServletRequest req) {
        auth.logout(h != null && h.startsWith("Bearer ") ? h.substring(7) : null, req.getRemoteAddr());
    }

    @GetMapping("/me")
    Principal me(HttpServletRequest req) {
        var p = CurrentUser.of(req);
        if (p == null) throw new BusinessException("UNAUTHORIZED", "Phiên đăng nhập đã hết hạn.");
        return p;
    }
}
