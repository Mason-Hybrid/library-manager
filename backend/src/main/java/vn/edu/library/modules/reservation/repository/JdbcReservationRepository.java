package vn.edu.library.modules.reservation.repository;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Repository;
import vn.edu.library.modules.reservation.domain.*;

@Repository
class JdbcReservationRepository implements ReservationRepository {
    private final NamedParameterJdbcTemplate jdbc;

    JdbcReservationRepository(NamedParameterJdbcTemplate jdbc) { this.jdbc = jdbc; }

    private static Reservation map(ResultSet rs, int i) throws SQLException {
        return new Reservation(rs.getLong("reservation_id"), rs.getLong("reader_id"), rs.getLong("copy_id"),
                rs.getObject("reserved_at", OffsetDateTime.class), rs.getObject("expires_at", OffsetDateTime.class),
                ReservationStatus.valueOf(rs.getString("status")));
    }

    @Override
    public Reservation insert(long readerId, long copyId, OffsetDateTime reservedAt, OffsetDateTime expiresAt) {
        return jdbc.queryForObject("""
                INSERT INTO reservation(reader_id, copy_id, reserved_at, expires_at, status)
                VALUES (:r, :c, :at, :exp, 'RESERVED') RETURNING *""",
                Map.of("r", readerId, "c", copyId, "at", reservedAt, "exp", expiresAt), JdbcReservationRepository::map);
    }

    @Override
    public Optional<Reservation> find(long id) {
        return jdbc.query("SELECT * FROM reservation WHERE reservation_id = :id", Map.of("id", id),
                JdbcReservationRepository::map).stream().findFirst();
    }

    @Override
    public Optional<Reservation> lock(long id) {
        return jdbc.query("SELECT * FROM reservation WHERE reservation_id = :id FOR UPDATE", Map.of("id", id),
                JdbcReservationRepository::map).stream().findFirst();
    }

    @Override
    public void updateStatus(long id, ReservationStatus s) {
        jdbc.update("UPDATE reservation SET status = :s WHERE reservation_id = :id", Map.of("s", s.name(), "id", id));
    }

    @Override
    public List<Reservation> findByReader(long readerId) {
        return jdbc.query("SELECT * FROM reservation WHERE reader_id = :r ORDER BY reservation_id DESC", Map.of("r", readerId),
                JdbcReservationRepository::map);
    }

    @Override
    public List<Reservation> findActiveByReader(long readerId) {
        return jdbc.query("SELECT * FROM reservation WHERE reader_id = :r AND status = 'RESERVED' ORDER BY reservation_id",
                Map.of("r", readerId), JdbcReservationRepository::map);
    }

    @Override
    public Optional<Reservation> findActiveByCopy(long copyId) {
        return jdbc.query("SELECT * FROM reservation WHERE copy_id = :c AND status = 'RESERVED'", Map.of("c", copyId),
                JdbcReservationRepository::map).stream().findFirst();
    }

    @Override
    public List<Long> findExpiredIds(OffsetDateTime now) {
        return jdbc.query("SELECT reservation_id FROM reservation WHERE status = 'RESERVED' AND expires_at <= :now ORDER BY reservation_id",
                Map.of("now", now), (rs, i) -> rs.getLong(1));
    }
}
