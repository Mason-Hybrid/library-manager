package vn.edu.library.modules.reservation.domain;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;

public interface ReservationRepository {
    Reservation insert(long readerId, long copyId, OffsetDateTime reservedAt, OffsetDateTime expiresAt);
    Optional<Reservation> find(long reservationId);
    Optional<Reservation> lock(long reservationId);
    void updateStatus(long reservationId, ReservationStatus status);
    List<Reservation> findByReader(long readerId);
    List<Reservation> findActiveByReader(long readerId);
    Optional<Reservation> findActiveByCopy(long copyId);
    List<Long> findExpiredIds(OffsetDateTime now);
}
