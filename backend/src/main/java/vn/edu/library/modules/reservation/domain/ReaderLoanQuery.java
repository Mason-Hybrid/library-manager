package vn.edu.library.modules.reservation.domain;

import vn.edu.library.modules.catalog.domain.DocType;

/**
 * Cổng truy vấn tình trạng mượn của độc giả mà Đặt mượn cần (MSG 04, 05, 06).
 * Thành phần Lưu hành hiện thực cổng này, nên phụ thuộc vẫn một chiều: Lưu hành → Đặt mượn.
 */
public interface ReaderLoanQuery {
    boolean hasActiveLoanOfTitle(long readerId, String titleId);
    int countActiveLoans(long readerId, DocType docType);
    boolean hasOverdue(long readerId);
}
