package vn.edu.library.modules.migration.domain;

import java.util.List;

public interface ImportLogRepository {
    List<ImportLog> findAll();

    ImportLog insert(ImportDataset dataset, String fileName, int totalRows, int importedCount,
                     int skippedCount, String performedBy, String performedByName);
}
