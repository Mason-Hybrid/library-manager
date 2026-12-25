package vn.edu.library.modules.auth.controller;

import jakarta.servlet.http.HttpServletRequest;
import java.util.List;
import org.springframework.web.bind.annotation.*;
import vn.edu.library.modules.auth.domain.Role;
import vn.edu.library.modules.auth.security.CurrentUser;
import vn.edu.library.modules.auth.security.RequireRole;
import vn.edu.library.modules.auth.service.IAuthService;

/** UC-12: Quản lý tài khoản và phân quyền (vai trò Quản trị). */
@RestController
@RequestMapping("/api/admin/accounts")
@RequireRole(Role.ADMIN)
class AccountController {
    record CreateRequest(String username, String password, Role role, Long readerId, String displayName) {}
    record RoleRequest(Role role) {}
    record ActiveRequest(boolean active) {}
    record PasswordRequest(String password) {}

    private final IAuthService auth;

    AccountController(IAuthService auth) { this.auth = auth; }

    @GetMapping
    List<IAuthService.AccountView> list() { return auth.listAccounts(); }

    @PostMapping
    IAuthService.AccountView create(@RequestBody CreateRequest r, HttpServletRequest req) {
        return auth.createAccount(r.username(), r.password(), r.role(), r.readerId(), r.displayName(), CurrentUser.of(req), req.getRemoteAddr());
    }

    @PutMapping("/{id}/role")
    void role(@PathVariable long id, @RequestBody RoleRequest r, HttpServletRequest req) {
        auth.assignRole(id, r.role(), CurrentUser.of(req), req.getRemoteAddr());
    }

    @PutMapping("/{id}/active")
    void active(@PathVariable long id, @RequestBody ActiveRequest r, HttpServletRequest req) {
        auth.setActive(id, r.active(), CurrentUser.of(req), req.getRemoteAddr());
    }

    @PutMapping("/{id}/password")
    void password(@PathVariable long id, @RequestBody PasswordRequest r, HttpServletRequest req) {
        auth.resetPassword(id, r.password(), CurrentUser.of(req), req.getRemoteAddr());
    }
}
