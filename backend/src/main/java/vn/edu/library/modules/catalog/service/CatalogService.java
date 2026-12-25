package vn.edu.library.modules.catalog.service;

import java.util.List;
import java.util.Optional;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import vn.edu.library.modules.catalog.domain.*;
import vn.edu.library.modules.history.service.IHistoryAuditService;
import vn.edu.library.shared.common.Actor;
import vn.edu.library.shared.exception.BusinessException;

@Service
class CatalogService implements ICatalogService {
    private static final int LOCK_RETRIES = 5;
    private final CatalogRepository repo;
    private final IHistoryAuditService audit;

    CatalogService(CatalogRepository repo, IHistoryAuditService audit) { this.repo = repo; this.audit = audit; }

    private static String req(String v, String field) {
        if (v == null || v.isBlank()) throw new BusinessException("INVALID", "Vui lòng nhập " + field + ".");
        return v.trim();
    }

    @Override
    @Transactional(readOnly = true)
    public List<TitleDetail> manageList(String keyword) {
        return repo.findTitlesForAdmin(keyword).stream().map(t -> new TitleDetail(t, repo.copiesOf(t.titleId()).stream()
                .map(c -> new CopyDetail(c, location(c.locationId()), c.status().label)).toList())).toList();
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
            repo.updateTitle(clean);
        }
        audit.recordAudit(by.accountId(), isNew ? "CREATE_TITLE" : "UPDATE_TITLE", "book_title", clean.titleId(), by.ip());
        return clean;
    }

    @Override
    @Transactional
    public BookCopy addCopy(String titleId, String barcode, String locationId, UsageMode usage, Actor by) {
        repo.findTitle(titleId).orElseThrow(() -> new BusinessException("NOT_FOUND", "Không tìm thấy đầu sách."));
        String bc = req(barcode, "mã bản sách").toUpperCase();
        if (repo.findCopyByBarcode(bc).isPresent()) throw new BusinessException("DUPLICATE", "Mã bản sách " + bc + " đã tồn tại.");
        repo.findLocation(req(locationId, "vị trí")).orElseThrow(() -> new BusinessException("NOT_FOUND", "Không tìm thấy vị trí."));
        var c = repo.insertCopy(titleId, bc, locationId, usage == null ? UsageMode.BORROWABLE : usage);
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
        return repo.searchTitles(keyword, docType).stream().map(t -> {
            var copies = repo.copiesOf(t.titleId());
            var borrowable = copies.stream().filter(c -> c.usageMode() == UsageMode.BORROWABLE).toList();
            var available = borrowable.stream().filter(c -> c.status() == CopyStatus.AVAILABLE).toList();
            var shown = available.isEmpty() ? copies : available;
            var locations = shown.stream().map(c -> location(c.locationId()).describe()).distinct().toList();
            return new TitleSummary(t, available.size(), borrowable.size(), !copies.isEmpty() && borrowable.isEmpty(), locations);
        }).toList();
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
