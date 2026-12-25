package vn.edu.library.modules.auth.domain;

public record UserAccount(long accountId, String username, String passwordHash, Role role,
                          Long readerId, String displayName, boolean active) {}
