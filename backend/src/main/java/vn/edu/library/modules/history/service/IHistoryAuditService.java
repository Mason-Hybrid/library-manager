package vn.edu.library.modules.history.service;

import java.util.List;
import vn.edu.library.modules.history.domain.EventType;
import vn.edu.library.modules.history.domain.HistoryEvent;

/** Giao diện dịch vụ công khai của thành phần Lịch sử và nhật ký (Bảng 3.14). Không gọi thành phần nào khác. */
public interface IHistoryAuditService {
    void appendEvent(EventType type, Long copyId, Long readerId, String readerCode, String barcode,
                     String refId, String performedBy, String detail);

    void recordAudit(Long accountId, String action, String targetType, String targetId, String ip);

    List<HistoryEvent> queryHistory(String keyword, Long readerId);

    /** UC-08 mức 3: nhật ký kiểm toán (Quản trị). */
    List<vn.edu.library.modules.history.domain.HistoryRepository.AuditEntry> queryAudit();
}
