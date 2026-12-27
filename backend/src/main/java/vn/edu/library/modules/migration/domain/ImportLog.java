package vn.edu.library.modules.migration.domain;

import java.time.OffsetDateTime;

/** Bản ghi lịch sử một đợt kiểm tra và nạp dữ liệu cũ (UC-11). */
public record ImportLog(long importId, OffsetDateTime occurredAt, ImportDataset dataset,
                        String fileName, int totalRows, int importedCount, int skippedCount,
                        String performedBy, String performedByName) {}
