package vn.edu.library.modules.circulation.repository;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.OffsetDateTime;
import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Repository;
import vn.edu.library.modules.circulation.domain.*;

@Repository
class JdbcLoanRepository implements LoanRepository {
    private final NamedParameterJdbcTemplate jdbc;

    JdbcLoanRepository(NamedParameterJdbcTemplate jdbc) { this.jdbc = jdbc; }

    private static LoanTransaction map(ResultSet rs, int i) throws SQLException {
        return new LoanTransaction(rs.getLong("loan_id"), rs.getLong("reader_id"), rs.getLong("copy_id"), rs.getLong("policy_id"),
                (Long) rs.getObject("reservation_id"), rs.getObject("borrowed_at", OffsetDateTime.class),
                rs.getObject("due_at", OffsetDateTime.class), rs.getObject("returned_at", OffsetDateTime.class),
                rs.getInt("renew_count"), LoanStatus.valueOf(rs.getString("status")));
    }

    @Override
    public LoanTransaction insert(long readerId, long copyId, long policyId, Long reservationId, OffsetDateTime at, OffsetDateTime due) {
        var p = new MapSqlParameterSource().addValue("r", readerId).addValue("c", copyId).addValue("p", policyId)
                .addValue("res", reservationId).addValue("at", at).addValue("due", due);
        return jdbc.queryForObject("""
                INSERT INTO loan_transaction(reader_id, copy_id, policy_id, reservation_id, borrowed_at, due_at, status)
                VALUES (:r, :c, :p, :res, :at, :due, 'ON_LOAN') RETURNING *""", p, JdbcLoanRepository::map);
    }

    @Override
    public Optional<LoanTransaction> lockActiveByCopy(long copyId) {
        return jdbc.query("SELECT * FROM loan_transaction WHERE copy_id = :c AND status = 'ON_LOAN' FOR UPDATE",
                Map.of("c", copyId), JdbcLoanRepository::map).stream().findFirst();
    }

    @Override
    public Optional<LoanTransaction> lock(long loanId) {
        return jdbc.query("SELECT * FROM loan_transaction WHERE loan_id = :id FOR UPDATE", Map.of("id", loanId), JdbcLoanRepository::map)
                .stream().findFirst();
    }

    @Override
    public void renew(long loanId, OffsetDateTime newDue) {
        jdbc.update("UPDATE loan_transaction SET due_at = :due, renew_count = renew_count + 1 WHERE loan_id = :id",
                Map.of("due", newDue, "id", loanId));
    }

    @Override
    public void markReturned(long loanId, OffsetDateTime at) {
        jdbc.update("UPDATE loan_transaction SET status = 'RETURNED', returned_at = :at WHERE loan_id = :id", Map.of("at", at, "id", loanId));
    }

    @Override
    public List<LoanTransaction> findActiveByReader(long readerId) {
        return jdbc.query("SELECT * FROM loan_transaction WHERE reader_id = :r AND status = 'ON_LOAN'", Map.of("r", readerId), JdbcLoanRepository::map);
    }

    @Override
    public List<LoanTransaction> findByReader(long readerId) {
        return jdbc.query("SELECT * FROM loan_transaction WHERE reader_id = :r ORDER BY loan_id DESC", Map.of("r", readerId), JdbcLoanRepository::map);
    }

    @Override
    public List<LoanTransaction> findActive() {
        return jdbc.query("SELECT * FROM loan_transaction WHERE status = 'ON_LOAN' ORDER BY due_at", JdbcLoanRepository::map);
    }

    @Override
    public List<LoanTransaction> findActiveByCopyIds(Collection<Long> copyIds) {
        if (copyIds == null || copyIds.isEmpty()) return List.of();
        return jdbc.query("SELECT * FROM loan_transaction WHERE status IN ('ON_LOAN','OVERDUE') AND copy_id IN (:ids)",
                Map.of("ids", copyIds), JdbcLoanRepository::map);
    }

    @Override
    public int countActiveByCopy(long copyId) {
        return jdbc.queryForObject("SELECT count(*) FROM loan_transaction WHERE copy_id = :c AND status = 'ON_LOAN'",
                Map.of("c", copyId), Integer.class);
    }
}
