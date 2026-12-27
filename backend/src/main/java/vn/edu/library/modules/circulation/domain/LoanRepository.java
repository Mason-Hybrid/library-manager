package vn.edu.library.modules.circulation.domain;

import java.time.OffsetDateTime;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface LoanRepository {
    LoanTransaction insert(long readerId, long copyId, long policyId, Long reservationId, OffsetDateTime borrowedAt, OffsetDateTime dueAt);
    Optional<LoanTransaction> lockActiveByCopy(long copyId);
    Optional<LoanTransaction> lock(long loanId);
    void renew(long loanId, OffsetDateTime newDue);
    void markReturned(long loanId, OffsetDateTime at);
    List<LoanTransaction> findActiveByReader(long readerId);
    List<LoanTransaction> findByReader(long readerId);
    List<LoanTransaction> findActive();
    List<LoanTransaction> findActiveByCopyIds(Collection<Long> copyIds);
    int countActiveByCopy(long copyId);
}
