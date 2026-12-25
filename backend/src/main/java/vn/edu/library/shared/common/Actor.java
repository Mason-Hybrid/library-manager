package vn.edu.library.shared.common;

/** Người thực hiện thao tác: dùng để ghi lịch sử và nhật ký kiểm toán. */
public record Actor(long accountId, String username, String ip) {}
