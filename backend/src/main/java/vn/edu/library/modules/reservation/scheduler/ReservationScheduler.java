package vn.edu.library.modules.reservation.scheduler;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import vn.edu.library.modules.reservation.service.IReservationService;

/** Bộ lập lịch hệ thống: mỗi 15 phút chuyển phiếu đặt quá hạn sang Hết hạn, trả bản sách về Sẵn sàng. */
@Component
class ReservationScheduler {
    private static final Logger log = LoggerFactory.getLogger(ReservationScheduler.class);
    private final IReservationService reservations;

    ReservationScheduler(IReservationService reservations) { this.reservations = reservations; }

    @Scheduled(fixedRateString = "${library.expire-holds-ms:900000}", initialDelay = 60000)
    void run() {
        int n = reservations.expireOverdueHolds();
        if (n > 0) log.info("Bộ lập lịch: {} phiếu đặt quá hạn đã chuyển sang Hết hạn", n);
    }
}
