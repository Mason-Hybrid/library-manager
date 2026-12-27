package vn.edu.library.modules.reader.repository;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.LocalDate;
import java.util.Map;
import java.util.Optional;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Repository;
import vn.edu.library.modules.reader.domain.*;

@Repository
class JdbcReaderRepository implements ReaderRepository {
    private final NamedParameterJdbcTemplate jdbc;

    JdbcReaderRepository(NamedParameterJdbcTemplate jdbc) { this.jdbc = jdbc; }

    private static Reader map(ResultSet rs, int i) throws SQLException {
        return new Reader(rs.getLong("reader_id"), rs.getString("reader_code"), rs.getString("full_name"), rs.getString("email"),
                ReaderGroup.valueOf(rs.getString("reader_group")), CardStatus.valueOf(rs.getString("card_status")),
                rs.getObject("card_expiry", LocalDate.class));
    }

    @Override
    public Optional<Reader> findById(long id) {
        return jdbc.query("SELECT * FROM reader WHERE reader_id = :id", Map.of("id", id), JdbcReaderRepository::map).stream().findFirst();
    }

    @Override
    public Optional<Reader> findByCode(String code) {
        return jdbc.query("SELECT * FROM reader WHERE upper(reader_code) = upper(:c)", Map.of("c", code), JdbcReaderRepository::map)
                .stream().findFirst();
    }

    private static String escapeLike(String s) {
        return s.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_");
    }

    @Override
    public java.util.List<Reader> search(String keyword) {
        String k = escapeLike(keyword == null ? "" : keyword.trim());
        return jdbc.query("""
                SELECT * FROM reader
                WHERE :k = '' OR upper(reader_code) LIKE upper('%' || :k || '%') ESCAPE '\\'
                   OR f_unaccent(lower(full_name)) LIKE '%' || f_unaccent(lower(:k)) || '%' ESCAPE '\\'
                ORDER BY reader_code LIMIT 200""", Map.of("k", k), JdbcReaderRepository::map);
    }

    private static org.springframework.jdbc.core.namedparam.MapSqlParameterSource params(Reader r) {
        return new org.springframework.jdbc.core.namedparam.MapSqlParameterSource()
                .addValue("id", r.readerId()).addValue("code", r.readerCode()).addValue("name", r.fullName())
                .addValue("email", r.email()).addValue("g", r.readerGroup().name()).addValue("s", r.cardStatus().name())
                .addValue("exp", r.cardExpiry());
    }

    @Override
    public Reader insert(Reader r) {
        return jdbc.queryForObject("""
                INSERT INTO reader(reader_code, full_name, email, reader_group, card_status, card_expiry)
                VALUES (:code, :name, :email, :g, :s, :exp) RETURNING *""", params(r), JdbcReaderRepository::map);
    }

    @Override
    public void update(Reader r) {
        jdbc.update("""
                UPDATE reader SET full_name = :name, email = :email, reader_group = :g, card_status = :s, card_expiry = :exp
                WHERE reader_id = :id""", params(r));
    }

    @Override
    public Optional<Reader> lock(long id) {
        return jdbc.query("SELECT * FROM reader WHERE reader_id = :id FOR UPDATE", Map.of("id", id), JdbcReaderRepository::map)
                .stream().findFirst();
    }
}
