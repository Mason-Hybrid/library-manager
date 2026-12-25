package vn.edu.library.modules.auth.domain;

/** Người dùng đang đăng nhập trong một phiên. */
public record Principal(long accountId, String username, Role role, Long readerId, String displayName) {}
