package vn.edu.library.modules.policy.repository;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Repository;
import vn.edu.library.modules.catalog.domain.DocType;
import vn.edu.library.modules.policy.domain.BorrowingPolicy;
import vn.edu.library.modules.policy.domain.PolicyRepository;
import vn.edu.library.modules.reader.domain.ReaderGroup;

@Repository
class JdbcPolicyRepository implements PolicyRepository {
    private final NamedParameterJdbcTemplate jdbc;

    JdbcPolicyRepository(NamedParameterJdbcTemplate jdbc) { this.jdbc = jdbc; }

    private static BorrowingPolicy map(ResultSet rs, int i) throws SQLException {
        return new BorrowingPolicy(rs.getLong("policy_id"), ReaderGroup.valueOf(rs.getString("reader_group")),
                DocType.valueOf(rs.getString("doc_type")), rs.getInt("max_items"), rs.getInt("loan_days"),
                rs.getInt("max_renewals"), rs.getInt("renew_days"), rs.getInt("hold_hours"), rs.getInt("version"),
                rs.getObject("effective_from", OffsetDateTime.class));
    }

    @Override
    public Optional<BorrowingPolicy> findApplicable(ReaderGroup g, DocType dt, OffsetDateTime at) {
        return jdbc.query("""
                SELECT * FROM borrowing_policy WHERE reader_group = :g AND doc_type = :dt AND effective_from <= :at
                ORDER BY effective_from DESC, version DESC LIMIT 1""", Map.of("g", g.name(), "dt", dt.name(), "at", at), JdbcPolicyRepository::map)
                .stream().findFirst();
    }

    @Override
    public void lockScope(ReaderGroup g, DocType dt) {
        jdbc.query("SELECT pg_advisory_xact_lock(hashtext(:k))", Map.of("k", g.name() + ":" + dt.name()), rs -> null);
    }

    @Override
    public Optional<BorrowingPolicy> findLatest(ReaderGroup g, DocType dt) {
        return jdbc.query("SELECT * FROM borrowing_policy WHERE reader_group = :g AND doc_type = :dt ORDER BY version DESC LIMIT 1",
                Map.of("g", g.name(), "dt", dt.name()), JdbcPolicyRepository::map).stream().findFirst();
    }

    @Override
    public Optional<BorrowingPolicy> findById(long id) {
        return jdbc.query("SELECT * FROM borrowing_policy WHERE policy_id = :id", Map.of("id", id), JdbcPolicyRepository::map)
                .stream().findFirst();
    }

    @Override
    public List<BorrowingPolicy> findAll() {
        return jdbc.query("SELECT * FROM borrowing_policy ORDER BY policy_id DESC", JdbcPolicyRepository::map);
    }

    @Override
    public BorrowingPolicy insert(ReaderGroup g, DocType dt, int maxItems, int loanDays, int maxRenewals, int renewDays, int holdHours,
                                  int version, OffsetDateTime effectiveFrom) {
        var p = new MapSqlParameterSource().addValue("g", g.name()).addValue("dt", dt.name()).addValue("mx", maxItems)
                .addValue("ld", loanDays).addValue("mr", maxRenewals).addValue("rd", renewDays).addValue("hh", holdHours).addValue("v", version)
                .addValue("ef", effectiveFrom);
        return jdbc.queryForObject("""
                INSERT INTO borrowing_policy(reader_group, doc_type, max_items, loan_days, max_renewals, renew_days, hold_hours, version, effective_from)
                VALUES (:g, :dt, :mx, :ld, :mr, :rd, :hh, :v, :ef) RETURNING *""", p, JdbcPolicyRepository::map);
    }

    @Override
    public String setting(String key) {
        return jdbc.query("SELECT setting_value FROM system_setting WHERE setting_key = :k", Map.of("k", key),
                (rs, i) -> rs.getString(1)).stream().findFirst().orElse(null);
    }

    @Override
    public void setSetting(String key, String value) {
        jdbc.update("""
                INSERT INTO system_setting VALUES (:k, :v)
                ON CONFLICT (setting_key) DO UPDATE SET setting_value = EXCLUDED.setting_value""", Map.of("k", key, "v", value));
    }
}
