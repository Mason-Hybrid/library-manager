package vn.edu.library.modules.reservation.service;

import java.util.Optional;
import vn.edu.library.modules.reservation.domain.Reservation;

/** Cổng đọc phiếu đặt đang giữ chỗ theo bản sách, tách khỏi ReservationService để tránh phụ thuộc vòng với Danh mục. */
public interface IReservationHoldQuery {
    Optional<Reservation> findActiveByCopy(long copyId);
}
