package vn.edu.library.modules.circulation.service;

import java.time.Clock;
import java.time.OffsetDateTime;
import java.util.Collection;
import java.util.HashMap;
import java.util.Map;
import org.springframework.stereotype.Component;
import vn.edu.library.modules.catalog.domain.CopyHoldingsQuery;
import vn.edu.library.modules.circulation.domain.LoanRepository;
import vn.edu.library.modules.circulation.domain.LoanStatus;
import vn.edu.library.modules.circulation.domain.LoanTransaction;
import vn.edu.library.modules.reservation.service.IReservationHoldQuery;
import vn.edu.library.shared.common.Codes;

/** Hiện thực cổng CopyHoldingsQuery bằng dữ liệu Lưu hành và cổng đọc giữ chỗ (phụ thuộc một chiều, không tạo vòng). */
@Component
class CopyHoldingsQueryAdapter implements CopyHoldingsQuery {
    private final LoanRepository loans;
    private final IReservationHoldQuery reservations;
    private final Clock clock;

    CopyHoldingsQueryAdapter(LoanRepository loans, IReservationHoldQuery reservations, Clock clock) {
        this.loans = loans;
        this.reservations = reservations;
        this.clock = clock;
    }

    @Override
    public Map<Long, HoldingTiming> activeTimingByCopyIds(Collection<Long> copyIds) {
        if (copyIds == null || copyIds.isEmpty()) return Map.of();
        OffsetDateTime now = OffsetDateTime.now(clock);
        var out = new HashMap<Long, HoldingTiming>();

        for (LoanTransaction l : loans.findActiveByCopyIds(copyIds)) {
            boolean isOverdue = l.status() == LoanStatus.OVERDUE || l.overdueAt(now);
            out.put(l.copyId(), new HoldingTiming(Codes.date(l.dueAt()), isOverdue, null));
        }

        for (Long copyId : copyIds) {
            if (copyId == null) continue;
            var res = reservations.findActiveByCopy(copyId)
                    .filter(r -> r.expiresAt().isAfter(now))
                    .orElse(null);
            if (res != null) {
                HoldingTiming existing = out.get(copyId);
                out.put(copyId, new HoldingTiming(
                        existing != null ? existing.expectedDue() : null,
                        existing != null && existing.overdue(),
                        Codes.dateTime(res.expiresAt())
                ));
            }
        }
        return out;
    }
}
