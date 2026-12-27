package vn.edu.library.modules.migration.repository;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.OffsetDateTime;
import java.util.List;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Repository;
import vn.edu.library.modules.migration.domain.ImportDataset;
import vn.edu.library.modules.migration.domain.ImportLog;
import vn.edu.library.modules.migration.domain.ImportLogRepository;

@Repository
class JdbcImportLogRepository implements ImportLogRepository {
    private final NamedParameterJdbcTemplate jdbc;

    JdbcImportLogRepository(NamedParameterJdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    private static ImportLog map(ResultSet rs, int i) throws SQLException {
        return new ImportLog(
                rs.getLong("import_id"),
                rs.getObject("occurred_at", OffsetDateTime.class),
                ImportDataset.valueOf(rs.getString("dataset")),
                rs.getString("file_name"),
                rs.getInt("total_rows"),
                rs.getInt("imported_count"),
                rs.getInt("skipped_count"),
                rs.getString("performed_by"),
                rs.getString("performed_by_name")
        );
    }

    @Override
    public List<ImportLog> findAll() {
        return jdbc.query("SELECT * FROM import_log ORDER BY import_id DESC LIMIT 200", JdbcImportLogRepository::map);
    }

    @Override
    public ImportLog insert(ImportDataset dataset, String fileName, int totalRows, int importedCount,
                            int skippedCount, String performedBy, String performedByName) {
        var p = new MapSqlParameterSource()
                .addValue("dataset", dataset.name())
                .addValue("fileName", fileName)
                .addValue("totalRows", totalRows)
                .addValue("importedCount", importedCount)
                .addValue("skippedCount", skippedCount)
                .addValue("performedBy", performedBy)
                .addValue("performedByName", performedByName);
        return jdbc.queryForObject("""
                INSERT INTO import_log(dataset, file_name, total_rows, imported_count, skipped_count, performed_by, performed_by_name)
                VALUES (:dataset, :fileName, :totalRows, :importedCount, :skippedCount, :performedBy, :performedByName)
                RETURNING *""", p, JdbcImportLogRepository::map);
    }
}
