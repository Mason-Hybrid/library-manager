package vn.edu.library.modules.policy.service;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;
import vn.edu.library.modules.catalog.domain.DocType;
import vn.edu.library.modules.policy.domain.BorrowingPolicy;
import vn.edu.library.modules.reader.domain.ReaderGroup;

/** Giao diện dịch vụ công khai của thành phần Quy định mượn trả (Bảng 3.14). Không gọi Lưu hành hay Đặt mượn. */
public interface IBorrowingPolicyService {
    record PolicyChange(ReaderGroup readerGroup, DocType docType, int maxItems, int loanDays, int maxRenewals,
                        int renewDays, int holdHours, OffsetDateTime effectiveFrom) {}

    Optional<BorrowingPolicy> findApplicablePolicy(ReaderGroup group, DocType docType);
    BorrowingPolicy getApplicablePolicy(ReaderGroup group, DocType docType);
    BorrowingPolicy getPolicy(long policyId);

    /**
     * Ném thông báo hạn mức nếu currentCount + adding vượt max_items.
     * msgCode: 6 khi đặt mượn (UC-07), 19 khi lập phiếu tại quầy (UC-04).
     */
    void validateQuota(BorrowingPolicy policy, int currentCount, int adding, int msgCode);

    BorrowingPolicy updatePolicy(PolicyChange change, long accountId, String username, String ip);
    List<BorrowingPolicy> listPolicies();

    boolean blockOverdue();
    void setBlockOverdue(boolean on, long accountId, String username, String ip);
}
