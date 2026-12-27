package vn.edu.library.modules.catalog.service;

import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import vn.edu.library.modules.catalog.domain.*;
import vn.edu.library.modules.history.service.IHistoryAuditService;
import vn.edu.library.shared.common.Actor;
import vn.edu.library.shared.exception.BusinessException;

@Service
class CatalogService implements ICatalogService {
    private static final int LOCK_RETRIES = 20;
    private final CatalogRepository repo;
    private final IHistoryAuditService audit;
    private final CopyHoldingsQuery holdingsQuery;

    CatalogService(CatalogRepository repo, IHistoryAuditService audit, CopyHoldingsQuery holdingsQuery) {
        this.repo = repo;
        this.audit = audit;
        this.holdingsQuery = holdingsQuery;
    }

    private static String req(String v, String field) {
        if (v == null || v.isBlank()) throw new BusinessException("INVALID", "Vui lòng nhập " + field + ".");
        return v.trim();
    }

    @Override
    @Transactional(readOnly = true)
    public List<TitleDetail> manageList(String keyword) {
        var titles = repo.findTitlesForAdmin(keyword);
        var ids = titles.stream().map(BookTitle::titleId).toList();
        Map<String, List<BookCopy>> byTitle = repo.copiesOfTitles(ids).stream()
                .collect(Collectors.groupingBy(BookCopy::titleId));
        Map<String, ShelfLocation> locMap = repo.allLocations().stream()
                .collect(Collectors.toMap(ShelfLocation::locationId, Function.identity()));
        return titles.stream().map(t -> new TitleDetail(t, byTitle.getOrDefault(t.titleId(), List.of()).stream()
                .map(c -> new CopyDetail(c, locMap.get(c.locationId()), c.status().label)).toList())).toList();
    }

    @Override
    public List<ShelfLocation> locations() { return repo.allLocations(); }

    @Override
    @Transactional
    public BookTitle saveTitle(BookTitle t, boolean isNew, Actor by) {
        if (t.docType() == null) throw new BusinessException("INVALID", "Vui lòng chọn loại tài liệu.");
        var clean = new BookTitle(req(t.titleId(), "mã sách").toUpperCase(), t.isbn(), req(t.title(), "tên sách"),
                req(t.authors(), "tác giả"), t.publisher(), t.publishYear(), t.docType(), t.active());
        if (isNew) {
            if (repo.findTitle(clean.titleId()).isPresent()) throw new BusinessException("DUPLICATE", "Mã sách " + clean.titleId() + " đã tồn tại.");
            repo.insertTitle(clean);
        } else {
            repo.findTitle(clean.titleId()).orElseThrow(() -> new BusinessException("NOT_FOUND", "Không tìm thấy đầu sách."));
            if (!clean.active() && repo.copiesOf(clean.titleId()).stream()
                    .anyMatch(c -> c.status() == CopyStatus.RESERVED || c.status() == CopyStatus.BORROWED)) {
                throw new BusinessException("IN_USE", "Đầu sách đang có bản sách được giữ chỗ hoặc đang mượn, không thể ngừng lưu hành.");
            }
            repo.updateTitle(clean);
        }
        audit.recordAudit(by.accountId(), isNew ? "CREATE_TITLE" : "UPDATE_TITLE", "book_title", clean.titleId(), by.ip());
        return clean;
    }

    @Override
    @Transactional
    public BookCopy addCopy(String titleId, String barcode, String locationId, UsageMode usage, Actor by) {
        return addCopy(titleId, barcode, locationId, usage, CopyStatus.AVAILABLE, by);
    }

    @Override
    @Transactional
    public BookCopy addCopy(String titleId, String barcode, String locationId, UsageMode usage, CopyStatus initialStatus, Actor by) {
        repo.findTitle(titleId).orElseThrow(() -> new BusinessException("NOT_FOUND", "Không tìm thấy đầu sách."));
        String bc = req(barcode, "mã bản sách").toUpperCase();
        if (repo.findCopyByBarcode(bc).isPresent()) throw new BusinessException("DUPLICATE", "Mã bản sách " + bc + " đã tồn tại.");
        repo.findLocation(req(locationId, "vị trí")).orElseThrow(() -> new BusinessException("NOT_FOUND", "Không tìm thấy vị trí."));
        CopyStatus st = initialStatus == null ? CopyStatus.AVAILABLE : initialStatus;
        if (st != CopyStatus.AVAILABLE && st != CopyStatus.DAMAGED && st != CopyStatus.LOST) {
            throw new BusinessException("INVALID", "Trạng thái khi thêm bản sách chỉ là Sẵn sàng, Hư hỏng hoặc Mất.");
        }
        var c = repo.insertCopy(titleId, bc, locationId, usage == null ? UsageMode.BORROWABLE : usage, st);
        audit.recordAudit(by.accountId(), "CREATE_COPY", "book_copy", bc, by.ip());
        return c;
    }

    @Override
    @Transactional
    public void manageCopy(long copyId, String locationId, UsageMode usage, CopyStatus status, Actor by) {
        var c = repo.lockCopy(copyId).orElseThrow(() -> new BusinessException("NOT_FOUND", "Không tìm thấy bản sách."));
        repo.findLocation(req(locationId, "vị trí")).orElseThrow(() -> new BusinessException("NOT_FOUND", "Không tìm thấy vị trí."));
        boolean inUse = c.status() == CopyStatus.RESERVED || c.status() == CopyStatus.BORROWED;
        if (inUse && (status != c.status() || usage != c.usageMode()))
            throw new BusinessException("IN_USE", "Bản sách " + c.barcode() + " đang " + c.status().label.toLowerCase()
                    + ". Chỉ đổi được vị trí; trạng thái đổi qua nghiệp vụ trả sách hoặc hủy phiếu đặt.");
        if (!inUse && (status == CopyStatus.RESERVED || status == CopyStatus.BORROWED))
            throw new BusinessException("INVALID", "Trạng thái Đang giữ chỗ, Đang mượn chỉ được đặt qua nghiệp vụ đặt mượn, lập phiếu.");
        repo.updateCopy(copyId, locationId, usage, status);
        audit.recordAudit(by.accountId(), "UPDATE_COPY:" + status, "book_copy", c.barcode(), by.ip());
    }

    @Override
    @Transactional
    public ShelfLocation addLocation(ShelfLocation l, Actor by) {
        var clean = new ShelfLocation(req(l.locationId(), "mã vị trí").toUpperCase(), req(l.branch(), "cơ sở"), req(l.room(), "phòng"),
                req(l.shelfCode(), "giá"), req(l.pickupCounter(), "quầy nhận sách"));
        if (repo.findLocation(clean.locationId()).isPresent()) throw new BusinessException("DUPLICATE", "Mã vị trí đã tồn tại.");
        repo.insertLocation(clean);
        audit.recordAudit(by.accountId(), "CREATE_LOCATION", "shelf_location", clean.locationId(), by.ip());
        return clean;
    }

    @Override
    @Transactional(readOnly = true)
    public List<TitleSummary> searchTitles(String keyword, DocType docType) {
        var titles = repo.searchTitles(keyword, docType);
        var ids = titles.stream().map(BookTitle::titleId).toList();
        Map<String, List<BookCopy>> byTitle = repo.copiesOfTitles(ids).stream()
                .collect(Collectors.groupingBy(BookCopy::titleId));
        Map<String, ShelfLocation> locMap = repo.allLocations().stream()
                .collect(Collectors.toMap(ShelfLocation::locationId, Function.identity()));
        return titles.stream().map(t -> {
            var copies = byTitle.getOrDefault(t.titleId(), List.of());
            var borrowable = copies.stream()
                    .filter(c -> c.usageMode() == UsageMode.BORROWABLE && c.status() != CopyStatus.DAMAGED && c.status() != CopyStatus.LOST)
                    .toList();
            var available = borrowable.stream().filter(c -> c.status() == CopyStatus.AVAILABLE).toList();
            var shown = available.isEmpty() ? copies : available;
            var locations = shown.stream()
                    .map(c -> locMap.get(c.locationId()))
                    .filter(l -> l != null)
                    .map(ShelfLocation::describe)
                    .distinct()
                    .toList();
            boolean readOnlyOnly = !copies.isEmpty() && copies.stream().allMatch(c -> c.usageMode() == UsageMode.READ_ONLY);
            return new TitleSummary(t, available.size(), borrowable.size(), readOnlyOnly, locations);
        }).toList();
    }

    @Override
    @Transactional(readOnly = true)
    public TitleHoldings titleHoldings(String titleId) {
        BookTitle t = repo.findTitle(titleId)
                .filter(BookTitle::active)
                .orElseThrow(() -> BusinessException.msg(1));
        var copies = repo.copiesOf(t.titleId());
        var borrowable = copies.stream()
                .filter(c -> c.usageMode() == UsageMode.BORROWABLE && c.status() != CopyStatus.DAMAGED && c.status() != CopyStatus.LOST)
                .toList();
        var available = borrowable.stream().filter(c -> c.status() == CopyStatus.AVAILABLE).toList();
        boolean readOnlyOnly = !copies.isEmpty() && copies.stream().allMatch(c -> c.usageMode() == UsageMode.READ_ONLY);
        Map<String, ShelfLocation> locMap = repo.allLocations().stream()
                .collect(Collectors.toMap(ShelfLocation::locationId, Function.identity()));
        var locations = copies.stream()
                .map(c -> locMap.get(c.locationId()))
                .filter(l -> l != null)
                .map(ShelfLocation::describe)
                .distinct()
                .toList();
        var timings = holdingsQuery.activeTimingByCopyIds(copies.stream().map(BookCopy::copyId).toList());
        var items = copies.stream().map(c -> {
            boolean isReadOnlyAvail = c.usageMode() == UsageMode.READ_ONLY && c.status() == CopyStatus.AVAILABLE;
            var ht = timings.get(c.copyId());
            return new CopyHolding(
                    c.copyId(),
                    c.barcode(),
                    c.usageMode(),
                    c.status(),
                    isReadOnlyAvail ? "READ_ONLY" : c.status().name(),
                    isReadOnlyAvail ? "Chỉ đọc tại chỗ" : c.status().label,
                    locMap.get(c.locationId()),
                    ht != null ? ht.expectedDue() : null,
                    ht != null && ht.overdue(),
                    ht != null ? ht.holdExpiresAt() : null
            );
        }).toList();
        return new TitleHoldings(t, locations, borrowable.size(), available.size(), readOnlyOnly, items);
    }

    @Override public List<BookTitle> allTitles() { return repo.allTitles(); }
    @Override public Optional<BookTitle> getTitle(String titleId) { return repo.findTitle(titleId); }
    @Override public List<BookCopy> copiesOf(String titleId) { return repo.copiesOf(titleId); }
    @Override public Optional<BookCopy> getCopy(long copyId) { return repo.findCopy(copyId); }

    @Override
    public Optional<BookCopy> findCopyByBarcode(String barcode) {
        return barcode == null ? Optional.empty() : repo.findCopyByBarcode(barcode.trim().toUpperCase());
    }

    @Override
    public BookTitle titleOfCopy(long copyId) {
        return repo.findTitle(repo.findCopy(copyId).orElseThrow().titleId()).orElseThrow();
    }

    @Override
    public ShelfLocation location(String locationId) {
        return repo.findLocation(locationId).orElseThrow();
    }

    /**
     * Khóa dòng bằng SELECT … FOR UPDATE. Khi giao dịch khác vừa giữ bản đang chờ, PostgreSQL bỏ dòng đó
     * sau khi kiểm tra lại và có thể trả rỗng dù còn bản khác; khi đó đọc lại (mức READ COMMITTED thấy dữ liệu mới).
     */
    @Override
    @Transactional(propagation = Propagation.MANDATORY)
    public Optional<BookCopy> lockAvailableCopy(String titleId) {
        for (int i = 0; i < LOCK_RETRIES; i++) {
            var c = repo.lockFirstAvailable(titleId);
            if (c.isPresent()) return c;
            if (!repo.existsAvailable(titleId)) return Optional.empty();
        }
        return Optional.empty();
    }

    @Override
    @Transactional(propagation = Propagation.MANDATORY)
    public BookCopy lockCopy(long copyId) {
        return repo.lockCopy(copyId).orElseThrow();
    }

    @Override
    @Transactional(propagation = Propagation.MANDATORY)
    public void updateCopyStatus(long copyId, CopyStatus status) {
        repo.updateStatus(copyId, status);
    }
}
