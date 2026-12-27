package vn.edu.library.modules.auth.service;

import java.security.SecureRandom;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;
import vn.edu.library.modules.auth.domain.AccountRepository;
import vn.edu.library.modules.auth.domain.Principal;
import vn.edu.library.modules.auth.domain.Role;
import vn.edu.library.modules.history.service.IHistoryAuditService;
import vn.edu.library.shared.exception.BusinessException;

@Service
class AuthService implements IAuthService {
    private record Session(Principal principal, Instant lastSeen) {}

    private final AccountRepository accounts;
    private final IHistoryAuditService audit;
    private final Clock clock;
    private final Duration idle;
    private final BCryptPasswordEncoder encoder = new BCryptPasswordEncoder();
    private final SecureRandom random = new SecureRandom();
    private final Map<String, Session> sessions = new ConcurrentHashMap<>();

    AuthService(AccountRepository accounts, IHistoryAuditService audit, Clock clock,
                @Value("${library.session-idle-minutes:30}") long idleMinutes) {
        this.accounts = accounts;
        this.audit = audit;
        this.clock = clock;
        this.idle = Duration.ofMinutes(idleMinutes);
    }

    @Override
    public LoginResult authenticate(String username, String password, String ip) {
        var acc = accounts.findByUsername(username == null ? "" : username.trim().toLowerCase())
                .filter(a -> a.active() && encoder.matches(password == null ? "" : password, a.passwordHash()));
        if (acc.isEmpty()) {
            String safeUser = username == null ? null : username.trim();
            if (safeUser != null && safeUser.length() > 50) safeUser = safeUser.substring(0, 50);
            audit.recordAudit(null, "LOGIN_FAILED", "USER", safeUser, ip);
            throw new BusinessException("UNAUTHORIZED", "Tên đăng nhập hoặc mật khẩu không đúng.");
        }
        var a = acc.get();
        accounts.touchLastLogin(a.accountId());
        var p = new Principal(a.accountId(), a.username(), a.role(), a.readerId(), a.displayName());
        byte[] b = new byte[32];
        random.nextBytes(b);
        String token = Base64.getUrlEncoder().withoutPadding().encodeToString(b);
        sessions.put(token, new Session(p, clock.instant()));
        audit.recordAudit(a.accountId(), "LOGIN", "USER", a.username(), ip);
        return new LoginResult(token, p);
    }

    @Override
    public Optional<Principal> authorize(String token) {
        if (token == null) return Optional.empty();
        Session s = sessions.get(token);
        if (s == null) return Optional.empty();
        Instant now = clock.instant();
        if (s.lastSeen().plus(idle).isBefore(now)) {   // phiên hết hạn khi không thao tác (CON-SEC)
            sessions.remove(token);
            return Optional.empty();
        }
        sessions.put(token, new Session(s.principal(), now));
        return Optional.of(s.principal());
    }

    @Override
    public void logout(String token, String ip) {
        Session s = token == null ? null : sessions.remove(token);
        if (s != null) audit.recordAudit(s.principal().accountId(), "LOGOUT", "USER", s.principal().username(), ip);
    }

    private static AccountView view(vn.edu.library.modules.auth.domain.UserAccount a) {
        return new AccountView(a.accountId(), a.username(), a.role(), a.readerId(), a.displayName(), a.active());
    }

    private static void checkPassword(String pw) {
        if (pw == null || pw.length() < 8) throw new BusinessException("INVALID", "Mật khẩu phải có ít nhất 8 ký tự.");
    }

    @Scheduled(fixedRate = 300000)
    void purgeExpiredSessions() {
        Instant now = clock.instant();
        sessions.values().removeIf(s -> s.lastSeen().plus(idle).isBefore(now));
    }

    /** Khóa tài khoản hoặc đổi vai trò thì phiên đang mở của tài khoản đó hết hiệu lực ngay. */
    private void dropSessions(long accountId) {
        sessions.values().removeIf(s -> s.principal().accountId() == accountId);
    }

    @Override
    public java.util.List<AccountView> listAccounts() {
        return accounts.findAll().stream().map(AuthService::view).toList();
    }

    @Override
    @org.springframework.transaction.annotation.Transactional
    public AccountView createAccount(String username, String password, Role role, Long readerId, String displayName, Principal by, String ip) {
        String u = username == null ? "" : username.trim().toLowerCase();
        if (!u.matches("[a-z0-9._]{3,50}")) throw new BusinessException("INVALID", "Tên đăng nhập 3–50 ký tự, chỉ gồm chữ thường không dấu, số, dấu chấm, gạch dưới.");
        if (role == null) throw new BusinessException("INVALID", "Vui lòng chọn vai trò.");
        if (role == Role.READER && readerId == null) throw new BusinessException("INVALID", "Tài khoản độc giả phải gắn với một độc giả.");
        if (role == Role.READER && accounts.findByReaderId(readerId).isPresent())
            throw new BusinessException("DUPLICATE", "Độc giả này đã có tài khoản.");
        checkPassword(password);
        if (accounts.findByUsername(u).isPresent()) throw new BusinessException("DUPLICATE", "Tên đăng nhập " + u + " đã tồn tại.");
        vn.edu.library.modules.auth.domain.UserAccount a;
        try {
            a = accounts.insert(u, encoder.encode(password), role, role == Role.READER ? readerId : null,
                    displayName == null || displayName.isBlank() ? u : displayName.trim());
        } catch (DataIntegrityViolationException e) {
            throw new BusinessException("INVALID", "Không tìm thấy hồ sơ độc giả hoặc thông tin tài khoản bị trùng.");
        }
        audit.recordAudit(by.accountId(), "CREATE_ACCOUNT:" + role, "user_account", u, ip);
        return view(a);
    }

    @Override
    @org.springframework.transaction.annotation.Transactional
    public void setActive(long accountId, boolean active, Principal by, String ip) {
        if (accountId == by.accountId() && !active) throw new BusinessException("INVALID", "Không tự khóa tài khoản đang dùng.");
        accounts.findById(accountId).orElseThrow(() -> new BusinessException("NOT_FOUND", "Không tìm thấy tài khoản."));
        accounts.setActive(accountId, active);
        if (!active) dropSessions(accountId);
        audit.recordAudit(by.accountId(), active ? "UNLOCK_ACCOUNT" : "LOCK_ACCOUNT", "user_account", String.valueOf(accountId), ip);
    }

    @Override
    @org.springframework.transaction.annotation.Transactional
    public void resetPassword(long accountId, String password, Principal by, String ip) {
        checkPassword(password);
        accounts.findById(accountId).orElseThrow(() -> new BusinessException("NOT_FOUND", "Không tìm thấy tài khoản."));
        accounts.setPassword(accountId, encoder.encode(password));
        dropSessions(accountId);
        audit.recordAudit(by.accountId(), "RESET_PASSWORD", "user_account", String.valueOf(accountId), ip);
    }

    @Override
    @org.springframework.transaction.annotation.Transactional
    public void assignRole(long accountId, Role role, Principal by, String ip) {
        var a = accounts.findById(accountId).orElseThrow(() -> new BusinessException("NOT_FOUND", "Không tìm thấy tài khoản."));
        if (accountId == by.accountId()) throw new BusinessException("INVALID", "Không tự đổi vai trò của tài khoản đang dùng.");
        if (role == Role.READER && a.readerId() == null) throw new BusinessException("INVALID", "Tài khoản chưa gắn độc giả nên không thể đổi sang vai trò Độc giả.");
        accounts.updateRole(accountId, role);
        dropSessions(accountId);
        audit.recordAudit(by.accountId(), "ASSIGN_ROLE:" + role, "user_account", String.valueOf(accountId), ip);
    }
}
