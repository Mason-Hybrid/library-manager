package vn.edu.library.modules.catalog.repository;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.Collection;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Repository;
import vn.edu.library.modules.catalog.domain.*;

@Repository
class JdbcCatalogRepository implements CatalogRepository {
    private final NamedParameterJdbcTemplate jdbc;

    JdbcCatalogRepository(NamedParameterJdbcTemplate jdbc) { this.jdbc = jdbc; }

    private static BookTitle title(ResultSet rs, int i) throws SQLException {
        return new BookTitle(rs.getString("title_id"), rs.getString("isbn"), rs.getString("title"), rs.getString("authors"),
                rs.getString("publisher"), (Integer) rs.getObject("publish_year"), DocType.valueOf(rs.getString("doc_type")),
                rs.getBoolean("active"));
    }

    private static BookCopy copy(ResultSet rs, int i) throws SQLException {
        return new BookCopy(rs.getLong("copy_id"), rs.getString("title_id"), rs.getString("location_id"), rs.getString("barcode"),
                CopyStatus.valueOf(rs.getString("status")), UsageMode.valueOf(rs.getString("usage_mode")));
    }

    private static String escapeLike(String s) {
        return s.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_");
    }

    /** Tìm có dấu và không dấu nhờ f_unaccent + chỉ mục pg_trgm (CON-TECH-04, NFR-PERF-01). */
    @Override
    public List<BookTitle> searchTitles(String keyword, DocType docType) {
        var p = new HashMap<String, Object>();
        var sql = new StringBuilder("SELECT * FROM book_title WHERE active");
        if (keyword != null && !keyword.isBlank()) {
            sql.append(" AND f_unaccent(lower(title || ' ' || authors || ' ' || coalesce(isbn,'') || ' ' || title_id))"
                     + " LIKE '%' || f_unaccent(lower(:k)) || '%' ESCAPE '\\'");
            p.put("k", escapeLike(keyword.trim()));
        }
        if (docType != null) { sql.append(" AND doc_type = :dt"); p.put("dt", docType.name()); }
        sql.append(" ORDER BY title LIMIT 100");
        return jdbc.query(sql.toString(), p, JdbcCatalogRepository::title);
    }

    @Override
    public List<BookTitle> allTitles() {
        return jdbc.query("SELECT * FROM book_title ORDER BY title_id", JdbcCatalogRepository::title);
    }

    @Override
    public Optional<BookTitle> findTitle(String titleId) {
        return jdbc.query("SELECT * FROM book_title WHERE title_id = :id", Map.of("id", titleId), JdbcCatalogRepository::title)
                .stream().findFirst();
    }

    @Override
    public List<BookCopy> copiesOf(String titleId) {
        return jdbc.query("SELECT * FROM book_copy WHERE title_id = :id ORDER BY copy_id", Map.of("id", titleId), JdbcCatalogRepository::copy);
    }

    @Override
    public List<BookCopy> copiesOfTitles(Collection<String> titleIds) {
        if (titleIds == null || titleIds.isEmpty()) return List.of();
        return jdbc.query("SELECT * FROM book_copy WHERE title_id IN (:ids) ORDER BY copy_id",
                Map.of("ids", titleIds), JdbcCatalogRepository::copy);
    }

    @Override
    public Optional<BookCopy> findCopy(long copyId) {
        return jdbc.query("SELECT * FROM book_copy WHERE copy_id = :id", Map.of("id", copyId), JdbcCatalogRepository::copy).stream().findFirst();
    }

    @Override
    public Optional<BookCopy> findCopyByBarcode(String barcode) {
        return jdbc.query("SELECT * FROM book_copy WHERE barcode = :b", Map.of("b", barcode), JdbcCatalogRepository::copy).stream().findFirst();
    }

    @Override
    public Optional<BookCopy> lockFirstAvailable(String titleId) {
        return jdbc.query("""
                SELECT * FROM book_copy
                WHERE title_id = :id AND status = 'AVAILABLE' AND usage_mode = 'BORROWABLE'
                ORDER BY copy_id LIMIT 1
                FOR UPDATE""", Map.of("id", titleId), JdbcCatalogRepository::copy).stream().findFirst();
    }

    @Override
    public boolean existsAvailable(String titleId) {
        return Boolean.TRUE.equals(jdbc.queryForObject("""
                SELECT EXISTS (SELECT 1 FROM book_copy WHERE title_id = :id AND status = 'AVAILABLE' AND usage_mode = 'BORROWABLE')""",
                Map.of("id", titleId), Boolean.class));
    }

    @Override
    public Optional<BookCopy> lockCopy(long copyId) {
        return jdbc.query("SELECT * FROM book_copy WHERE copy_id = :id FOR UPDATE", Map.of("id", copyId), JdbcCatalogRepository::copy)
                .stream().findFirst();
    }

    @Override
    public void updateStatus(long copyId, CopyStatus status) {
        jdbc.update("UPDATE book_copy SET status = :s WHERE copy_id = :id", Map.of("s", status.name(), "id", copyId));
    }

    private static ShelfLocation loc(ResultSet rs, int i) throws SQLException {
        return new ShelfLocation(rs.getString("location_id"), rs.getString("branch"), rs.getString("room"),
                rs.getString("shelf_code"), rs.getString("pickup_counter"));
    }

    @Override
    public List<ShelfLocation> allLocations() {
        return jdbc.query("SELECT * FROM shelf_location ORDER BY location_id", JdbcCatalogRepository::loc);
    }

    @Override
    public List<BookTitle> findTitlesForAdmin(String keyword) {
        var p = new HashMap<String, Object>();
        var sql = new StringBuilder("SELECT * FROM book_title WHERE 1=1");
        if (keyword != null && !keyword.isBlank()) {
            sql.append(" AND f_unaccent(lower(title || ' ' || authors || ' ' || coalesce(isbn,'') || ' ' || title_id))"
                     + " LIKE '%' || f_unaccent(lower(:k)) || '%' ESCAPE '\\'");
            p.put("k", escapeLike(keyword.trim()));
        }
        sql.append(" ORDER BY title_id LIMIT 200");
        return jdbc.query(sql.toString(), p, JdbcCatalogRepository::title);
    }

    private static Map<String, Object> titleParams(BookTitle t) {
        var m = new HashMap<String, Object>();
        m.put("id", t.titleId()); m.put("isbn", t.isbn()); m.put("title", t.title()); m.put("authors", t.authors());
        m.put("pub", t.publisher()); m.put("yr", t.publishYear()); m.put("dt", t.docType().name()); m.put("active", t.active());
        return m;
    }

    @Override
    public void insertTitle(BookTitle t) {
        jdbc.update("""
                INSERT INTO book_title(title_id, isbn, title, authors, publisher, publish_year, doc_type, active)
                VALUES (:id, :isbn, :title, :authors, :pub, :yr, :dt, :active)""", titleParams(t));
    }

    @Override
    public void updateTitle(BookTitle t) {
        jdbc.update("""
                UPDATE book_title SET isbn = :isbn, title = :title, authors = :authors, publisher = :pub,
                  publish_year = :yr, doc_type = :dt, active = :active WHERE title_id = :id""", titleParams(t));
    }

    @Override
    public BookCopy insertCopy(String titleId, String barcode, String locationId, UsageMode usage) {
        return insertCopy(titleId, barcode, locationId, usage, CopyStatus.AVAILABLE);
    }

    @Override
    public BookCopy insertCopy(String titleId, String barcode, String locationId, UsageMode usage, CopyStatus status) {
        return jdbc.queryForObject("""
                INSERT INTO book_copy(title_id, location_id, barcode, status, usage_mode)
                VALUES (:t, :l, :b, :s, :u) RETURNING *""",
                Map.of("t", titleId, "l", locationId, "b", barcode, "s", status.name(), "u", usage.name()),
                JdbcCatalogRepository::copy);
    }

    @Override
    public void updateCopy(long copyId, String locationId, UsageMode usage, CopyStatus status) {
        jdbc.update("UPDATE book_copy SET location_id = :l, usage_mode = :u, status = :s WHERE copy_id = :id",
                Map.of("l", locationId, "u", usage.name(), "s", status.name(), "id", copyId));
    }

    @Override
    public void insertLocation(ShelfLocation l) {
        jdbc.update("INSERT INTO shelf_location VALUES (:id, :b, :r, :s, :c)",
                Map.of("id", l.locationId(), "b", l.branch(), "r", l.room(), "s", l.shelfCode(), "c", l.pickupCounter()));
    }

    @Override
    public Optional<ShelfLocation> findLocation(String locationId) {
        return jdbc.query("SELECT * FROM shelf_location WHERE location_id = :id", Map.of("id", locationId),
                (rs, i) -> new ShelfLocation(rs.getString("location_id"), rs.getString("branch"), rs.getString("room"),
                        rs.getString("shelf_code"), rs.getString("pickup_counter"))).stream().findFirst();
    }
}
