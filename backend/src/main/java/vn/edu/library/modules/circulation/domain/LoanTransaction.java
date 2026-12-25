package vn.edu.library.modules.circulation.domain;

import java.time.OffsetDateTime;
import vn.edu.library.shared.common.Codes;

/** Phiếu mượn: mỗi dòng gắn một bản sách và đúng phiên bản quy định đã áp dụng. */
public record LoanTransaction(long loanId, long readerId, long copyId, long policyId, Long reservationId,
                              OffsetDateTime borrowedAt, OffsetDateTime dueAt, OffsetDateTime returnedAt,
                              int renewCount, LoanStatus status) {
    public String code() { return Codes.loan(loanId); }
    public boolean overdueAt(OffsetDateTime now) { return status == LoanStatus.ON_LOAN && dueAt.isBefore(now); }
}
