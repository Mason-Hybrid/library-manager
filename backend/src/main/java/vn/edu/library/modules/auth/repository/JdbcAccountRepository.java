package vn.edu.library.modules.auth.repository;

import java.util.Map;
import java.util.Optional;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Repository;
import vn.edu.library.modules.auth.domain.AccountRepository;
import vn.edu.library.modules.auth.domain.Role;
import vn.edu.library.modules.auth.domain.UserAccount;

@Repository
class JdbcAccountRepository implements AccountRepository {
    private final NamedParameterJdbcTemplate jdbc;

    JdbcAccountRepository(NamedParameterJdbcTemplate jdbc) { this.jdbc = jdbc; }

    @Override
    public Optional<UserAccount> findByUsername(String username) {
        return jdbc.query("""
                SELECT a.account_id, a.username, a.password_hash, r.role_name, a.reader_id, a.display_name, a.active
                FROM user_account a JOIN role r ON r.role_id = a.role_id WHERE a.username = :u""",
                Map.of("u", username),
                (rs, i) -> new UserAccount(rs.getLong(1), rs.getString(2), rs.getString(3), Role.valueOf(rs.getString(4)),
                        (Long) rs.getObject(5), rs.getString(6), rs.getBoolean(7)))
            .stream().findFirst();
    }

    private static final String SELECT = """
            SELECT a.account_id, a.username, a.password_hash, r.role_name, a.reader_id, a.display_name, a.active
            FROM user_account a JOIN role r ON r.role_id = a.role_id""";

    private static UserAccount map(java.sql.ResultSet rs, int i) throws java.sql.SQLException {
        return new UserAccount(rs.getLong(1), rs.getString(2), rs.getString(3), Role.valueOf(rs.getString(4)),
                (Long) rs.getObject(5), rs.getString(6), rs.getBoolean(7));
    }

    @Override
    public java.util.List<UserAccount> findAll() {
        return jdbc.query(SELECT + " ORDER BY a.account_id", JdbcAccountRepository::map);
    }

    @Override
    public Optional<UserAccount> findById(long id) {
        return jdbc.query(SELECT + " WHERE a.account_id = :id", Map.of("id", id), JdbcAccountRepository::map).stream().findFirst();
    }

    @Override
    public Optional<UserAccount> findByReaderId(long readerId) {
        return jdbc.query(SELECT + " WHERE a.reader_id = :rid", Map.of("rid", readerId), JdbcAccountRepository::map).stream().findFirst();
    }

    @Override
    public UserAccount insert(String username, String hash, Role role, Long readerId, String displayName) {
        var p = new org.springframework.jdbc.core.namedparam.MapSqlParameterSource().addValue("u", username).addValue("h", hash)
                .addValue("r", role.name()).addValue("rid", readerId).addValue("d", displayName);
        Long id = jdbc.queryForObject("""
                INSERT INTO user_account(username, password_hash, role_id, reader_id, display_name)
                VALUES (:u, :h, (SELECT role_id FROM role WHERE role_name = :r), :rid, :d) RETURNING account_id""", p, Long.class);
        return findById(id).orElseThrow();
    }

    @Override
    public void setActive(long id, boolean active) {
        jdbc.update("UPDATE user_account SET active = :a WHERE account_id = :id", Map.of("a", active, "id", id));
    }

    @Override
    public void setPassword(long id, String hash) {
        jdbc.update("UPDATE user_account SET password_hash = :h WHERE account_id = :id", Map.of("h", hash, "id", id));
    }

    @Override
    public void touchLastLogin(long accountId) {
        jdbc.update("UPDATE user_account SET last_login_at = now() WHERE account_id = :id", Map.of("id", accountId));
    }

    @Override
    public void updateRole(long accountId, Role role) {
        jdbc.update("UPDATE user_account SET role_id = (SELECT role_id FROM role WHERE role_name = :r) WHERE account_id = :id",
                Map.of("r", role.name(), "id", accountId));
    }
}
