package vn.edu.library.modules.history.domain;

import java.util.List;

public interface HistoryRepository {
    void append(EventType type, Long copyId, Long readerId, String readerCode, String barcode,
                String refId, String performedBy, String detail);
    void audit(Long accountId, String action, String targetType, String targetId, String ip);
    List<HistoryEvent> search(String keyword, Long readerId, int limit);
    record AuditEntry(long auditId, Long accountId, String action, String targetType, String targetId,
                      java.time.OffsetDateTime occurredAt, String ipAddress) {}
    List<AuditEntry> audits(int limit);
}
