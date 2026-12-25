package vn.edu.library.modules.auth.service;

import java.util.Optional;
import vn.edu.library.modules.auth.domain.Principal;
import vn.edu.library.modules.auth.domain.Role;

/** Giao diện dịch vụ công khai của thành phần Xác thực và phân quyền (Bảng 3.14). */
public interface IAuthService {
    record LoginResult(String token, Principal principal) {}

    LoginResult authenticate(String username, String password, String ip);

    /** Trả người dùng của phiên nếu phiên còn hiệu lực; gia hạn thời gian không thao tác. */
    Optional<Principal> authorize(String token);

    void logout(String token, String ip);

    void assignRole(long accountId, Role role, Principal by, String ip);

    // ----- UC-12: quản lý tài khoản và phân quyền (Quản trị) -----
    record AccountView(long accountId, String username, Role role, Long readerId, String displayName, boolean active) {}

    java.util.List<AccountView> listAccounts();
    AccountView createAccount(String username, String password, Role role, Long readerId, String displayName, Principal by, String ip);
    void setActive(long accountId, boolean active, Principal by, String ip);
    void resetPassword(long accountId, String password, Principal by, String ip);
}
