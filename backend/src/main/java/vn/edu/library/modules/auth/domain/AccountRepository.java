package vn.edu.library.modules.auth.domain;

import java.util.Optional;

public interface AccountRepository {
    Optional<UserAccount> findByUsername(String username);
    Optional<UserAccount> findByReaderId(long readerId);
    void touchLastLogin(long accountId);
    void updateRole(long accountId, Role role);
    java.util.List<UserAccount> findAll();
    java.util.Optional<UserAccount> findById(long accountId);
    UserAccount insert(String username, String passwordHash, Role role, Long readerId, String displayName);
    void setActive(long accountId, boolean active);
    void setPassword(long accountId, String passwordHash);
}
