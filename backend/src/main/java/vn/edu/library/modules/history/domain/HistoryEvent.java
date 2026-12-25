package vn.edu.library.modules.history.domain;

import java.time.OffsetDateTime;

/** Một dòng lịch sử giao dịch; chỉ thêm, không sửa, không xóa. */
public record HistoryEvent(long eventId, EventType eventType, Long copyId, Long readerId, String readerCode,
                           String barcode, String refId, OffsetDateTime occurredAt, String performedBy, String detail) {}
