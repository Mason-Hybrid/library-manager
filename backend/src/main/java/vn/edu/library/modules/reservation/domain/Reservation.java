package vn.edu.library.modules.reservation.domain;

import java.time.OffsetDateTime;
import vn.edu.library.shared.common.Codes;

public record Reservation(long reservationId, long readerId, long copyId, OffsetDateTime reservedAt,
                          OffsetDateTime expiresAt, ReservationStatus status) {
    public String code() { return Codes.reservation(reservationId); }
}
