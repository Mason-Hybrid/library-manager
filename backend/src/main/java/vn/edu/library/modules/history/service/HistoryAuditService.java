package vn.edu.library.modules.history.service;

import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import vn.edu.library.modules.history.domain.EventType;
import vn.edu.library.modules.history.domain.HistoryEvent;
import vn.edu.library.modules.history.domain.HistoryRepository;

@Service
class HistoryAuditService implements IHistoryAuditService {
    private final HistoryRepository repo;

    HistoryAuditService(HistoryRepository repo) { this.repo = repo; }

    /** Ghi trong cùng giao dịch của nghiệp vụ gọi tới: nghiệp vụ hủy thì dòng lịch sử cũng hủy. */
    @Override
    @Transactional(propagation = Propagation.MANDATORY)
    public void appendEvent(EventType type, Long copyId, Long readerId, String readerCode, String barcode,
                            String refId, String performedBy, String detail) {
        repo.append(type, copyId, readerId, readerCode, barcode, refId, performedBy, detail);
    }

    @Override
    @Transactional
    public void recordAudit(Long accountId, String action, String targetType, String targetId, String ip) {
        repo.audit(accountId, action, targetType, targetId, ip);
    }

    @Override
    @Transactional(readOnly = true)
    public List<HistoryRepository.AuditEntry> queryAudit() { return repo.audits(300, 0); }

    @Override
    @Transactional(readOnly = true)
    public List<HistoryRepository.AuditEntry> queryAudit(int limit, int offset) {
        return repo.audits(Math.max(1, Math.min(limit, 500)), Math.max(0, offset));
    }

    @Override
    @Transactional(readOnly = true)
    public List<HistoryEvent> queryHistory(String keyword, Long readerId) {
        return repo.search(keyword, null, readerId, 300, 0);
    }

    @Override
    @Transactional(readOnly = true)
    public List<HistoryEvent> queryHistory(String keyword, EventType eventType, Long readerId, int limit, int offset) {
        return repo.search(keyword, eventType, readerId, Math.max(1, Math.min(limit, 500)), Math.max(0, offset));
    }

    @Override
    @Transactional(readOnly = true)
    public HistoryStats stats() {
        return new HistoryStats(repo.countTodayEvents(), repo.countAllEvents());
    }
}
