package vn.edu.library.modules.reservation.service;

import java.time.Clock;
import java.time.OffsetDateTime;
import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import vn.edu.library.modules.catalog.domain.BookCopy;
import vn.edu.library.modules.catalog.domain.CopyStatus;
import vn.edu.library.modules.catalog.domain.DocType;
import vn.edu.library.modules.catalog.domain.UsageMode;
import vn.edu.library.modules.catalog.service.ICatalogService;
import vn.edu.library.modules.history.domain.EventType;
import vn.edu.library.modules.history.service.IHistoryAuditService;
import vn.edu.library.modules.policy.service.IBorrowingPolicyService;
import vn.edu.library.modules.reader.domain.Reader;
import vn.edu.library.modules.reader.service.IReaderService;
import vn.edu.library.modules.reservation.domain.*;
import vn.edu.library.shared.common.Codes;
import vn.edu.library.shared.exception.BusinessException;

/** UC-07: Đặt mượn trực tuyến, kiểm soát bản sách cuối. */
@Service
class ReservationService implements IReservationService {
    private final ReservationRepository repo;
    private final ICatalogService catalog;
    private final IReaderService readers;
    private final IBorrowingPolicyService policy;
    private final IHistoryAuditService history;
    private final ReaderLoanQuery loans;
    private final Clock clock;

    ReservationService(ReservationRepository repo, ICatalogService catalog, IReaderService readers,
                       IBorrowingPolicyService policy, IHistoryAuditService history, ReaderLoanQuery loans, Clock clock) {
        this.repo = repo;
        this.catalog = catalog;
        this.readers = readers;
        this.policy = policy;
        this.history = history;
        this.loans = loans;
        this.clock = clock;
    }

    @Override
    @Transactional(readOnly = true)
    public Preview preview(long readerId, String titleId) {
        var t = catalog.getTitle(titleId).filter(x -> x.active()).orElseThrow(() -> BusinessException.msg(1));
        var r = readers.get(readerId);
        var p = policy.findApplicablePolicy(r.readerGroup(), t.docType()).orElseThrow(() -> BusinessException.msg(8));
        var copies = catalog.copiesOf(titleId);
        var c = copies.stream().filter(x -> x.usageMode() == UsageMode.BORROWABLE && x.status() == CopyStatus.AVAILABLE).findFirst()
                .or(() -> copies.stream().filter(x -> x.usageMode() == UsageMode.BORROWABLE).findFirst())
                .or(() -> copies.stream().findFirst());
        String counter = c.map(x -> catalog.location(x.locationId()).pickupCounter()).orElse("–");
        return new Preview(t.titleId(), t.title(), t.authors(), t.docType().label, counter, p.holdHours(), p.version());
    }

    @Override
    @Transactional
    public PlaceResult place(long readerId, String titleId, String by) {
        Reader r = readers.lock(readerId);                       // yêu cầu của cùng một độc giả xếp hàng
        var t = catalog.getTitle(titleId).filter(x -> x.active()).orElseThrow(() -> BusinessException.msg(1));   // BR 02
        var copies = catalog.copiesOf(titleId);
        if (!copies.isEmpty() && copies.stream().allMatch(c -> c.usageMode() == UsageMode.READ_ONLY)) throw BusinessException.msg(2);
        if (!readers.checkCardStatus(r)) throw BusinessException.msg(3);                                          // BR 03
        if (loans.hasActiveLoanOfTitle(readerId, titleId) || hasActiveOfTitle(readerId, titleId, null)) throw BusinessException.msg(4);
        if (policy.blockOverdue() && loans.hasOverdue(readerId)) throw BusinessException.msg(5);
        var now = OffsetDateTime.now(clock);
        var p = policy.findApplicablePolicy(r.readerGroup(), t.docType()).orElseThrow(() -> BusinessException.msg(8));
        int used = loans.countActiveLoans(readerId, t.docType()) + countActive(readerId, t.docType(), List.of());
        policy.validateQuota(p, used, 1, 6);

        BookCopy copy = catalog.lockAvailableCopy(titleId).orElseThrow(() -> BusinessException.msg(7));          // BR 04
        catalog.updateCopyStatus(copy.copyId(), CopyStatus.RESERVED);                                             // BR 06
        Reservation res;
        try {
            res = repo.insert(readerId, copy.copyId(), now, now.plusHours(p.holdHours()));
        } catch (DuplicateKeyException e) {                     // chỉ mục duy nhất có điều kiện chặn bản ghi thứ hai
            throw BusinessException.msg(7);
        }
        history.appendEvent(EventType.RESERVE, copy.copyId(), readerId, r.readerCode(), copy.barcode(), res.code(), by,
                "Giữ " + p.holdHours() + " giờ");
        String counter = catalog.location(copy.locationId()).pickupCounter();
        return new PlaceResult(res.reservationId(), res.code(), counter, Codes.dateTime(res.expiresAt()));
    }

    /** Thứ tự khóa thống nhất mọi nơi: độc giả → bản sách → phiếu đặt, để không xảy ra khóa chết. */
    @Override
    @Transactional
    public void cancel(long readerId, long reservationId, String by) {                                            // BR 07
        var x0 = repo.find(reservationId).filter(y -> y.readerId() == readerId).orElseThrow(() -> BusinessException.msg(11));
        var c = catalog.lockCopy(x0.copyId());
        var x = repo.lock(reservationId).orElseThrow();
        if (x.status() != ReservationStatus.RESERVED) throw BusinessException.msg(11);
        release(x, c, ReservationStatus.CANCELLED, EventType.CANCEL_RESERVATION, by, "Độc giả hủy");
    }

    @Override
    @Transactional
    public int expireOverdueHolds() {
        var now = OffsetDateTime.now(clock);
        int n = 0;
        for (long id : repo.findExpiredIds(now)) {
            var c = catalog.lockCopy(repo.find(id).orElseThrow().copyId());
            var x = repo.lock(id).orElseThrow();
            // Kiểm tra lại sau khi khóa: độc giả có thể vừa nhận sách tại quầy
            if (x.status() != ReservationStatus.RESERVED || x.expiresAt().isAfter(now)) continue;
            release(x, c, ReservationStatus.EXPIRED, EventType.EXPIRE_RESERVATION, "Bộ lập lịch", "Quá thời hạn giữ sách");
            n++;
        }
        return n;
    }

    @Override
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public boolean expireHoldIfOverdue(long reservationId, String performedBy) {
        var x0 = repo.find(reservationId);
        if (x0.isEmpty()) return false;
        var c = catalog.lockCopy(x0.get().copyId());
        var x = repo.lock(reservationId);
        if (x.isEmpty()) return false;
        var now = OffsetDateTime.now(clock);
        if (x.get().status() != ReservationStatus.RESERVED || x.get().expiresAt().isAfter(now)) return false;
        release(x.get(), c, ReservationStatus.EXPIRED, EventType.EXPIRE_RESERVATION,
                performedBy == null || performedBy.isBlank() ? "Hệ thống" : performedBy, "Quá thời hạn giữ sách");
        return true;
    }

    private void release(Reservation x, BookCopy c, ReservationStatus to, EventType ev, String by, String detail) {
        repo.updateStatus(x.reservationId(), to);
        // BR 07: chỉ trả bản sách về Sẵn sàng khi bản sách còn ở trạng thái Đang giữ chỗ.
        if (c.status() == CopyStatus.RESERVED) {
            catalog.updateCopyStatus(c.copyId(), CopyStatus.AVAILABLE);
        }
        history.appendEvent(ev, c.copyId(), x.readerId(), readers.get(x.readerId()).readerCode(), c.barcode(), x.code(), by, detail);
    }

    @Override
    @Transactional(propagation = Propagation.MANDATORY)
    public Optional<Reservation> lockForUpdate(long reservationId) { return repo.lock(reservationId); }

    @Override
    @Transactional(propagation = Propagation.MANDATORY)
    public void fulfill(long reservationId) { repo.updateStatus(reservationId, ReservationStatus.FULFILLED); }

    private Row row(Reservation x) {
        var c = catalog.getCopy(x.copyId()).orElseThrow();
        var t = catalog.titleOfCopy(x.copyId());
        return new Row(x.reservationId(), x.code(), t.titleId(), t.title(), c.copyId(), c.barcode(),
                Codes.dateTime(x.reservedAt()), Codes.dateTime(x.expiresAt()), x.status().name(), x.status().label);
    }

    @Override
    public List<Row> listByReader(long readerId) { return repo.findByReader(readerId).stream().map(this::row).toList(); }

    @Override
    public List<Row> activeByReader(long readerId) { return repo.findActiveByReader(readerId).stream().map(this::row).toList(); }

    @Override
    public Optional<Reservation> findActiveByCopy(long copyId) { return repo.findActiveByCopy(copyId); }

    @Override
    public int countActive(long readerId, DocType docType, Collection<Long> excludeIds) {
        var now = OffsetDateTime.now(clock);
        return (int) repo.findActiveByReader(readerId).stream()
                .filter(x -> !excludeIds.contains(x.reservationId()))
                .filter(x -> x.expiresAt().isAfter(now))
                .filter(x -> catalog.titleOfCopy(x.copyId()).docType() == docType).count();
    }

    @Override
    public boolean titleHasActiveReservation(String titleId) {
        var now = OffsetDateTime.now(clock);
        return catalog.copiesOf(titleId).stream()
                .anyMatch(c -> repo.findActiveByCopy(c.copyId()).filter(x -> x.expiresAt().isAfter(now)).isPresent());
    }

    @Override
    public boolean hasActiveOfTitle(long readerId, String titleId, Long excludeId) {
        var now = OffsetDateTime.now(clock);
        return repo.findActiveByReader(readerId).stream()
                .filter(x -> excludeId == null || x.reservationId() != excludeId)
                .filter(x -> x.expiresAt().isAfter(now))
                .anyMatch(x -> catalog.titleOfCopy(x.copyId()).titleId().equals(titleId));
    }

}
