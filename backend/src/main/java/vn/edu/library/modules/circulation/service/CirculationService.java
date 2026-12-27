package vn.edu.library.modules.circulation.service;

import java.time.Clock;
import java.time.OffsetDateTime;
import java.util.*;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.edu.library.modules.catalog.domain.*;
import vn.edu.library.modules.catalog.service.ICatalogService;
import vn.edu.library.modules.circulation.domain.LoanRepository;
import vn.edu.library.modules.circulation.domain.LoanTransaction;
import vn.edu.library.modules.history.domain.EventType;
import vn.edu.library.modules.history.service.IHistoryAuditService;
import vn.edu.library.modules.policy.domain.BorrowingPolicy;
import vn.edu.library.modules.policy.service.IBorrowingPolicyService;
import vn.edu.library.modules.reader.domain.Reader;
import vn.edu.library.modules.reader.domain.ReaderGroup;
import vn.edu.library.modules.reader.service.IReaderService;
import vn.edu.library.modules.reservation.domain.Reservation;
import vn.edu.library.modules.reservation.domain.ReservationStatus;
import vn.edu.library.modules.reservation.service.IReservationService;
import vn.edu.library.shared.common.Codes;
import vn.edu.library.shared.exception.BusinessException;

@Service
class CirculationService implements ICirculationService {
    private final LoanRepository loans;
    private final ICatalogService catalog;
    private final IReaderService readers;
    private final IBorrowingPolicyService policy;
    private final IReservationService reservations;
    private final IHistoryAuditService history;
    private final ReaderLoanQueryAdapter loanQuery;
    private final Clock clock;

    CirculationService(LoanRepository loans, ICatalogService catalog, IReaderService readers, IBorrowingPolicyService policy,
                       IReservationService reservations, IHistoryAuditService history, ReaderLoanQueryAdapter loanQuery, Clock clock) {
        this.loans = loans;
        this.catalog = catalog;
        this.readers = readers;
        this.policy = policy;
        this.reservations = reservations;
        this.history = history;
        this.loanQuery = loanQuery;
        this.clock = clock;
    }

    private OffsetDateTime now() { return OffsetDateTime.now(clock); }

    private BorrowingPolicy applicablePolicy(ReaderGroup group, DocType dt) {
        return policy.findApplicablePolicy(group, dt).orElseThrow(() -> BusinessException.msg(22));
    }

    private Reader validReader(Reader r) {                                         // UC-04 BR 01
        if (!readers.checkCardStatus(r)) throw BusinessException.msg(13);
        if (policy.blockOverdue() && loanQuery.hasOverdue(r.readerId())) throw BusinessException.msg(14);
        return r;
    }

    private List<Long> reservationIds(List<ItemRef> items) {
        return items.stream().map(ItemRef::reservationId).filter(Objects::nonNull).toList();
    }

    /** Đang mượn + phiếu giữ chỗ khác + số bản trong danh sách không vượt hạn mức (UC-04 BR 03). */
    private void checkQuota(Reader r, List<ItemRef> items, DocType dt) {
        var p = applicablePolicy(r.readerGroup(), dt);
        int current = loanQuery.countActiveLoans(r.readerId(), dt) + reservations.countActive(r.readerId(), dt, reservationIds(items));
        int adding = (int) items.stream().filter(i -> catalog.titleOfCopy(i.copyId()).docType() == dt).count();
        policy.validateQuota(p, current, adding, 19);
    }

    @Override
    @Transactional(readOnly = true)
    public ReaderDesk checkReader(String code) {
        Reader r = validReader(readers.findByCode(code).orElseThrow(() -> BusinessException.msg(12)));
        var quotas = Arrays.stream(DocType.values()).map(dt -> {
            var p = applicablePolicy(r.readerGroup(), dt);
            int used = loanQuery.countActiveLoans(r.readerId(), dt) + reservations.countActive(r.readerId(), dt, List.of());
            return new Quota(dt.name(), dt.label, p.maxItems(), Math.max(0, p.maxItems() - used));
        }).toList();
        return new ReaderDesk(r.readerId(), r.readerCode(), r.fullName(), r.readerGroup().label, r.cardStatus().name(),
                r.cardExpiry().toString(), quotas, reservations.activeByReader(r.readerId()));
    }

    @Override
    public DeskItem validateItem(long readerId, List<ItemRef> items, String barcode) {
        return validateItem(readerId, items, barcode, "Hệ thống");
    }

    @Override
    public DeskItem validateItem(long readerId, List<ItemRef> items, String barcode, String performedBy) { // UC-04 BR 02, BR 03
        Reader r = readers.get(readerId);
        BookCopy c = catalog.findCopyByBarcode(barcode).orElseThrow(() -> BusinessException.msg(15));
        if (items.stream().anyMatch(i -> i.copyId() == c.copyId())) throw BusinessException.msg(15);
        if (c.usageMode() == UsageMode.READ_ONLY) throw BusinessException.msg(16);
        Reservation res = null;
        if (c.status() == CopyStatus.RESERVED) {
            Reservation activeRes = reservations.findActiveByCopy(c.copyId()).orElse(null);
            if (activeRes != null && !activeRes.expiresAt().isAfter(now())) {
                reservations.expireHoldIfOverdue(activeRes.reservationId(), performedBy);
                throw BusinessException.msg(17, Map.of("MA_BAN", c.barcode(), "TRANG_THAI", "Hết hạn giữ sách"));
            }
            if (activeRes == null || activeRes.readerId() != readerId) {
                throw BusinessException.msg(17, Map.of("MA_BAN", c.barcode(), "TRANG_THAI", "Đang giữ chỗ cho người khác"));
            }
            res = activeRes;
        } else if (c.status() != CopyStatus.AVAILABLE) {
            throw BusinessException.msg(17, Map.of("MA_BAN", c.barcode(), "TRANG_THAI", c.status().label));
        }
        BookTitle t = catalog.getTitle(c.titleId()).orElseThrow();
        Long resId = res == null ? null : res.reservationId();
        boolean sameTitle = loanQuery.hasActiveLoanOfTitle(readerId, t.titleId())
                || reservations.hasActiveOfTitle(readerId, t.titleId(), resId)
                || items.stream().anyMatch(i -> catalog.titleOfCopy(i.copyId()).titleId().equals(t.titleId()));
        if (sameTitle) throw BusinessException.msg(18);
        var all = new ArrayList<>(items);
        all.add(new ItemRef(c.copyId(), resId));
        checkQuota(r, all, t.docType());
        var p = applicablePolicy(r.readerGroup(), t.docType());
        return new DeskItem(c.copyId(), c.barcode(), t.titleId(), t.title(), t.docType().label, resId,
                res == null ? null : res.code(), Codes.date(now().plusDays(p.loanDays())));
    }

    @Override
    @Transactional
    public List<LoanLine> borrow(long readerId, List<ItemRef> items, String by) {
        if (items == null || items.isEmpty()) throw BusinessException.msg(20);                      // BR 04
        var seenCopies = new HashSet<Long>();
        for (ItemRef i : items) {
            if (!seenCopies.add(i.copyId())) throw BusinessException.msg(15);
        }
        Reader r = validReader(readers.lock(readerId));
        var sorted = items.stream().sorted(Comparator.comparingLong(ItemRef::copyId)).toList();
        var copies = new LinkedHashMap<ItemRef, BookCopy>();
        for (ItemRef i : sorted) {                                                                  // BR 05: khóa và kiểm tra lại
            BookCopy c = catalog.lockCopy(i.copyId());
            if (i.reservationId() != null) {
                var x = reservations.lockForUpdate(i.reservationId()).orElse(null);
                boolean ok = c.status() == CopyStatus.RESERVED && x != null && x.status() == ReservationStatus.RESERVED
                        && x.copyId() == c.copyId() && x.readerId() == readerId && x.expiresAt().isAfter(now());
                if (!ok) throw BusinessException.msg(21, Map.of("MA_BAN", c.barcode()));
            } else if (c.status() != CopyStatus.AVAILABLE || c.usageMode() != UsageMode.BORROWABLE) {
                throw BusinessException.msg(21, Map.of("MA_BAN", c.barcode()));
            }
            copies.put(i, c);
        }
        var titles = new HashSet<String>();
        for (ItemRef i : sorted) {                                                                  // không mượn trùng đầu sách
            String tid = copies.get(i).titleId();
            if (!titles.add(tid) || loanQuery.hasActiveLoanOfTitle(readerId, tid)
                    || reservations.hasActiveOfTitle(readerId, tid, i.reservationId())) throw BusinessException.msg(18);
        }
        sorted.stream().map(i -> catalog.titleOfCopy(i.copyId()).docType()).distinct().forEach(dt -> checkQuota(r, sorted, dt));

        var out = new ArrayList<LoanLine>();
        for (ItemRef i : sorted) {                                                                  // BR 07
            BookCopy c = copies.get(i);
            BookTitle t = catalog.getTitle(c.titleId()).orElseThrow();
            var p = applicablePolicy(r.readerGroup(), t.docType());
            LoanTransaction l;
            try {
                l = loans.insert(readerId, c.copyId(), p.policyId(), i.reservationId(), now(), now().plusDays(p.loanDays()));
            } catch (DuplicateKeyException e) {
                throw BusinessException.msg(21, Map.of("MA_BAN", c.barcode()));
            }
            catalog.updateCopyStatus(c.copyId(), CopyStatus.BORROWED);
            if (i.reservationId() != null) reservations.fulfill(i.reservationId());
            history.appendEvent(EventType.LOAN, c.copyId(), readerId, r.readerCode(), c.barcode(), l.code(), by,
                    i.reservationId() != null ? "Nhận sách từ phiếu đặt " + Codes.reservation(i.reservationId()) : "Mượn trực tiếp tại quầy");
            out.add(new LoanLine(l.loanId(), l.code(), c.barcode(), Codes.date(l.dueAt())));
        }
        return out;
    }

    @Override
    @Transactional
    public LoanLine returnCopy(String barcode, CopyStatus condition, String by) {
        if (condition != CopyStatus.AVAILABLE && condition != CopyStatus.DAMAGED && condition != CopyStatus.LOST)
            throw new BusinessException("INVALID", "Tình trạng sau khi trả chỉ là bình thường, hư hỏng hoặc mất.");
        var noLoan = new BusinessException("NO_LOAN", "Không có phiếu mượn đang mở cho mã bản sách này.");
        BookCopy c0 = catalog.findCopyByBarcode(barcode).orElseThrow(() -> noLoan);
        BookCopy c = catalog.lockCopy(c0.copyId());
        LoanTransaction l = loans.lockActiveByCopy(c.copyId()).orElseThrow(() -> noLoan);
        loans.markReturned(l.loanId(), now());
        catalog.updateCopyStatus(c.copyId(), condition);
        history.appendEvent(EventType.RETURN, c.copyId(), l.readerId(), readers.get(l.readerId()).readerCode(), c.barcode(), l.code(), by,
                "Tình trạng sau khi trả: " + (condition == CopyStatus.AVAILABLE ? "bình thường" : condition.label.toLowerCase()));
        return new LoanLine(l.loanId(), l.code(), c.barcode(), Codes.date(l.dueAt()));
    }

    @Override
    @Transactional
    public LoanLine renew(long loanId, Long readerId, String by) {
        LoanTransaction l = loans.lock(loanId).orElseThrow(() -> new BusinessException("NO_LOAN", "Không tìm thấy phiếu mượn."));
        if (readerId != null && l.readerId() != readerId)
            throw new BusinessException("FORBIDDEN", "Bạn chỉ gia hạn được phiếu mượn của mình.");
        if (l.status() != vn.edu.library.modules.circulation.domain.LoanStatus.ON_LOAN)
            throw new BusinessException("RENEW_CLOSED", "Phiếu mượn đã đóng, không gia hạn được.");
        Reader r = readers.get(l.readerId());
        if (!readers.checkCardStatus(r))
            throw new BusinessException("RENEW_CARD", "Thẻ độc giả đã hết hạn hoặc đang bị khóa. Không thể gia hạn.");
        var cur = now();
        if (l.overdueAt(cur))
            throw new BusinessException("RENEW_OVERDUE", "Phiếu mượn đã quá hạn, không thể gia hạn. Vui lòng mang sách đến quầy để trả.");
        if (policy.blockOverdue() && loanQuery.hasOverdue(r.readerId()))
            throw new BusinessException("RENEW_OVERDUE", "Độc giả đang có tài liệu quá hạn chưa trả. Vui lòng trả sách trước khi gia hạn.");
        BookTitle t = catalog.titleOfCopy(l.copyId());
        var p = applicablePolicy(r.readerGroup(), t.docType());                 // quy định hiện hành
        if (l.renewCount() >= p.maxRenewals())
            throw new BusinessException("RENEW_LIMIT", "Đã gia hạn tối đa " + p.maxRenewals() + " lần theo quy định hiện hành.");
        if (reservations.titleHasActiveReservation(t.titleId()))                              // Bảng 3.7, xem rủi ro R-06
            throw new BusinessException("RENEW_RESERVED", "Đầu sách đang có người đặt mượn, không gia hạn được.");
        var newDue = l.dueAt().plusDays(p.renewDays());
        loans.renew(l.loanId(), newDue);
        var c = catalog.getCopy(l.copyId()).orElseThrow();
        history.appendEvent(EventType.RENEW, c.copyId(), r.readerId(), r.readerCode(), c.barcode(), l.code(), by,
                "Gia hạn lần " + (l.renewCount() + 1) + ", thêm " + p.renewDays() + " ngày, hạn mới " + Codes.date(newDue));
        return new LoanLine(l.loanId(), l.code(), c.barcode(), Codes.date(newDue));
    }

    private LoanRow row(LoanTransaction l) {
        var c = catalog.getCopy(l.copyId()).orElseThrow();
        var t = catalog.titleOfCopy(l.copyId());
        var r = readers.get(l.readerId());
        boolean over = l.overdueAt(now());
        int maxRenewals = policy.findApplicablePolicy(r.readerGroup(), t.docType()).map(BorrowingPolicy::maxRenewals).orElse(0);
        return new LoanRow(l.loanId(), l.code(), t.titleId(), t.title(), c.barcode(), r.readerCode(), r.fullName(),
                Codes.date(l.borrowedAt()), Codes.date(l.dueAt()), over ? "OVERDUE" : l.status().name(),
                over ? "Quá hạn" : l.status().label, over, policy.getPolicy(l.policyId()).version(),
                l.renewCount(), maxRenewals);
    }

    @Override
    @Transactional(readOnly = true)
    public List<LoanRow> loansOfReader(long readerId) { return loans.findByReader(readerId).stream().map(this::row).toList(); }

    @Override
    @Transactional(readOnly = true)
    public List<LoanRow> activeLoans() { return loans.findActive().stream().map(this::row).toList(); }

    /** Đối soát toàn bộ đầu sách và bản sách, bao gồm READ_ONLY, DAMAGED và LOST. */
    @Override
    @Transactional(readOnly = true)
    public List<ReconcileRow> reconcile() {
        var out = new ArrayList<ReconcileRow>();
        for (BookTitle t : catalog.allTitles()) {
            var cs = catalog.copiesOf(t.titleId());
            int a = 0, rs = 0, b = 0, damaged = 0, lost = 0, readOnly = 0, valid = 0, bad = 0;
            for (BookCopy c : cs) {
                boolean hasRes = reservations.findActiveByCopy(c.copyId()).isPresent();
                int nLoan = loans.countActiveByCopy(c.copyId());
                if (c.usageMode() == UsageMode.READ_ONLY) {
                    readOnly++;
                    if (c.status() == CopyStatus.DAMAGED) damaged++;
                    else if (c.status() == CopyStatus.LOST) lost++;
                    if (hasRes || nLoan > 0 || c.status() == CopyStatus.RESERVED || c.status() == CopyStatus.BORROWED) bad++;
                    continue;
                }
                switch (c.status()) {
                    case AVAILABLE -> a++;
                    case RESERVED -> rs++;
                    case BORROWED -> b++;
                    case DAMAGED -> damaged++;
                    case LOST -> lost++;
                }
                if (c.status() != CopyStatus.DAMAGED && c.status() != CopyStatus.LOST) valid++;
                if (nLoan > 1 || (c.status() == CopyStatus.RESERVED) != hasRes || (c.status() == CopyStatus.BORROWED) != (nLoan == 1)) bad++;
            }
            out.add(new ReconcileRow(t.titleId(), t.title(), a, rs, b, damaged, lost, readOnly, valid, cs.size(), bad,
                    a + rs + b == valid && bad == 0));
        }
        return out;
    }
}
