package vn.edu.library.modules.policy.domain;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;
import vn.edu.library.modules.catalog.domain.DocType;
import vn.edu.library.modules.reader.domain.ReaderGroup;

public interface PolicyRepository {
    Optional<BorrowingPolicy> findApplicable(ReaderGroup g, DocType dt, OffsetDateTime at);
    Optional<BorrowingPolicy> findLatest(ReaderGroup g, DocType dt);
    void lockScope(ReaderGroup g, DocType dt);
    Optional<BorrowingPolicy> findById(long id);
    List<BorrowingPolicy> findAll();
    BorrowingPolicy insert(ReaderGroup g, DocType dt, int maxItems, int loanDays, int maxRenewals, int renewDays, int holdHours,
                           int version, OffsetDateTime effectiveFrom);
    String setting(String key);
    void setSetting(String key, String value);
}
