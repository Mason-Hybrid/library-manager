package vn.edu.library.modules.migration.service;

import java.util.List;
import java.util.Map;
import vn.edu.library.modules.migration.domain.ImportDataset;
import vn.edu.library.modules.migration.domain.ImportLog;
import vn.edu.library.shared.common.Actor;

/** Giao diện dịch vụ công khai cho UC-11: kiểm tra và nhập dữ liệu cũ từ tệp CSV. */
public interface IMigrationService {
    record CheckResult(int id, String name, boolean passed, int failCount, String detail) {}

    record RowError(int checkId, String message) {}

    record RowResult(int lineNumber, Map<String, String> raw, Map<String, Object> normalized,
                     boolean ok, List<RowError> errors) {}

    record ValidationReport(ImportDataset dataset, String fileName, int totalRows, int validCount,
                            int errorCount, List<CheckResult> checks, List<RowResult> rows) {}

    record CommitResult(int importedCount, int skippedCount, ImportLog log, String message) {}

    List<ImportLog> logs();

    ValidationReport validate(ImportDataset dataset, String fileName, String csvText);

    CommitResult commit(ImportDataset dataset, String fileName, String csvText,
                        boolean skipInvalid, Actor actor, String actorDisplayName);
}
