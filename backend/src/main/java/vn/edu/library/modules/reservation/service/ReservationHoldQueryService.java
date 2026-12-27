package vn.edu.library.modules.reservation.service;

import java.util.Optional;
import org.springframework.stereotype.Service;
import vn.edu.library.modules.reservation.domain.Reservation;
import vn.edu.library.modules.reservation.domain.ReservationRepository;

@Service
class ReservationHoldQueryService implements IReservationHoldQuery {
    private final ReservationRepository repo;

    ReservationHoldQueryService(ReservationRepository repo) {
        this.repo = repo;
    }

    @Override
    public Optional<Reservation> findActiveByCopy(long copyId) {
        return repo.findActiveByCopy(copyId);
    }
}
