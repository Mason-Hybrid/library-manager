package vn.edu.library.modules.history.repository;

import java.time.OffsetDateTime;
import java.util.HashMap;
import java.util.List;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Repository;
import vn.edu.library.modules.history.domain.EventType;
import vn.edu.library.modules.history.domain.HistoryEvent;
import vn.edu.library.modules.history.domain.HistoryRepository;

@Repository
class JdbcHistoryRepository implements HistoryRepository {
    private final NamedParameterJdbcTemplate jdbc;

    JdbcHistoryRepository(NamedParameterJdbcTemplate jdbc) { this.jdbc = jdbc; }

    @Override
    public void append(EventType type, Long copyId, Long readerId, String readerCode, String barcode,
                       String refId, String performedBy, String detail) {
        var p = new MapSqlParameterSource()
                .addValue("t", type.name()).addValue("c", copyId).addValue("r", readerId)
                .addValue("rc", readerCode).addValue("bc", barcode).addValue("ref", refId)
                .addValue("by", performedBy).addValue("d", detail);
        jdbc.update("""
                INSERT INTO transaction_history(event_type, copy_id, reader_id, reader_code, barcode, ref_id, occurred_at, performed_by, detail)
                VALUES (:t, :c, :r, :rc, :bc, :ref, now(), :by, :d)""", p);
    }

    @Override
    public void audit(Long accountId, String action, String targetType, String targetId, String ip) {
        var p = new MapSqlParameterSource().addValue("a", accountId).addValue("act", action)
                .addValue("tt", targetType).addValue("ti", targetId).addValue("ip", ip);
        jdbc.update("""
                INSERT INTO audit_log(account_id, action, target_type, target_id, occurred_at, ip_address)
                VALUES (:a, :act, :tt, :ti, now(), :ip)""", p);
    }

    @Override
    public List<AuditEntry> audits(int limit) {
        return jdbc.query("SELECT * FROM audit_log ORDER BY audit_id DESC LIMIT :l", java.util.Map.of("l", limit),
                (rs, i) -> new AuditEntry(rs.getLong("audit_id"), (Long) rs.getObject("account_id"), rs.getString("action"),
                        rs.getString("target_type"), rs.getString("target_id"), rs.getObject("occurred_at", OffsetDateTime.class),
                        rs.getString("ip_address")));
    }

    @Override
    public List<HistoryEvent> search(String keyword, Long readerId, int limit) {
        var sql = new StringBuilder("SELECT * FROM transaction_history WHERE 1=1");
        var p = new HashMap<String, Object>();
        if (readerId != null) { sql.append(" AND reader_id = :rid"); p.put("rid", readerId); }
        if (keyword != null && !keyword.isBlank()) {
            sql.append(" AND (upper(reader_code) LIKE :k OR upper(barcode) LIKE :k OR upper(ref_id) LIKE :k)");
            p.put("k", "%" + keyword.trim().toUpperCase() + "%");
        }
        sql.append(" ORDER BY event_id DESC LIMIT :lim");
        p.put("lim", limit);
        return jdbc.query(sql.toString(), p, (rs, i) -> new HistoryEvent(rs.getLong("event_id"),
                EventType.valueOf(rs.getString("event_type")), (Long) rs.getObject("copy_id"), (Long) rs.getObject("reader_id"),
                rs.getString("reader_code"), rs.getString("barcode"), rs.getString("ref_id"),
                rs.getObject("occurred_at", OffsetDateTime.class), rs.getString("performed_by"), rs.getString("detail")));
    }
}
