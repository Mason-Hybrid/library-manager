package vn.edu.library.modules.policy.service;

import java.time.Clock;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.edu.library.modules.catalog.domain.DocType;
import vn.edu.library.modules.history.domain.EventType;
import vn.edu.library.modules.history.service.IHistoryAuditService;
import vn.edu.library.modules.policy.domain.BorrowingPolicy;
import vn.edu.library.modules.policy.domain.PolicyRepository;
import vn.edu.library.modules.reader.domain.ReaderGroup;
import vn.edu.library.shared.common.Codes;
import vn.edu.library.shared.exception.BusinessException;
import vn.edu.library.shared.exception.ConfigurationMissingException;

@Service
class BorrowingPolicyService implements IBorrowingPolicyService {
    private static final String BLOCK_OVERDUE = "block_overdue";
    private final PolicyRepository repo;
    private final IHistoryAuditService history;
    private final Clock clock;

    BorrowingPolicyService(PolicyRepository repo, IHistoryAuditService history, Clock clock) {
        this.repo = repo;
        this.history = history;
        this.clock = clock;
    }

    @Override
    public Optional<BorrowingPolicy> findApplicablePolicy(ReaderGroup group, DocType docType) {
        return repo.findApplicable(group, docType, OffsetDateTime.now(clock));
    }

    @Override
    public BorrowingPolicy getApplicablePolicy(ReaderGroup group, DocType docType) {
        return findApplicablePolicy(group, docType).orElseThrow(
                () -> new ConfigurationMissingException("Chưa cấu hình quy định cho " + group + " / " + docType));
    }

    @Override
    public BorrowingPolicy getPolicy(long policyId) { return repo.findById(policyId).orElseThrow(); }

    @Override
    public void validateQuota(BorrowingPolicy p, int currentCount, int adding, int msgCode) {
        if (currentCount + adding > p.maxItems()) {
            throw BusinessException.msg(msgCode, Map.of("X", p.maxItems(), "NHOM", p.readerGroup().label));
        }
    }

    @Override
    @Transactional
    public BorrowingPolicy updatePolicy(PolicyChange c, long accountId, String username, String ip) {
        if (c.maxItems() <= 0 || c.loanDays() <= 0 || c.maxRenewals() < 0 || c.renewDays() <= 0 || c.holdHours() <= 0 || c.effectiveFrom() == null) {
            throw new BusinessException("INVALID", "Giá trị không hợp lệ: các ô phải là số dương và có ngày áp dụng.");
        }
        repo.lockScope(c.readerGroup(), c.docType());
        int version = repo.findLatest(c.readerGroup(), c.docType()).map(BorrowingPolicy::version).orElse(0) + 1;
        var p = repo.insert(c.readerGroup(), c.docType(), c.maxItems(), c.loanDays(), c.maxRenewals(), c.renewDays(), c.holdHours(),
                version, c.effectiveFrom());
        history.appendEvent(EventType.POLICY_CHANGE, null, null, null, null, "P" + p.policyId(), username,
                c.readerGroup().label + " – " + c.docType().label + ": phiên bản " + version + ", áp dụng từ " + Codes.date(p.effectiveFrom()));
        history.recordAudit(accountId, "UPDATE_POLICY", "borrowing_policy", String.valueOf(p.policyId()), ip);
        return p;
    }

    @Override
    public List<BorrowingPolicy> listPolicies() { return repo.findAll(); }

    @Override
    public boolean blockOverdue() { return "true".equals(repo.setting(BLOCK_OVERDUE)); }

    @Override
    @Transactional
    public void setBlockOverdue(boolean on, long accountId, String username, String ip) {
        repo.setSetting(BLOCK_OVERDUE, String.valueOf(on));
        history.appendEvent(EventType.POLICY_CHANGE, null, null, null, null, null, username,
                "Chặn khi còn sách quá hạn: " + (on ? "bật" : "tắt"));
        history.recordAudit(accountId, "SET_BLOCK_OVERDUE:" + on, "system_setting", BLOCK_OVERDUE, ip);
    }
}
