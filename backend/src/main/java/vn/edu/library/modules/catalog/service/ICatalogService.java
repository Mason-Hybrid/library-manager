package vn.edu.library.modules.catalog.service;

import java.util.List;
import java.util.Optional;
import vn.edu.library.modules.catalog.domain.*;

/** Giao diện dịch vụ công khai của thành phần Danh mục và kho sách (Bảng 3.14). */
public interface ICatalogService {
    /** Kết quả tra cứu: đầu sách kèm số bản còn mượn được và vị trí (UC-01). */
    record TitleSummary(BookTitle title, int availableCount, int borrowableCount, boolean readOnlyOnly, List<String> locations) {}
    /** Chi tiết từng bản sách cho hộp thoại tra cứu (UC-01). */
    record CopyHolding(long copyId, String barcode, UsageMode usageMode, CopyStatus status,
                       String displayStatus, String statusLabel, ShelfLocation location,
                       String expectedDue, boolean overdue, String holdExpiresAt) {}
    record TitleHoldings(BookTitle title, List<String> locations, int borrowableCount,
                         int availableCount, boolean readOnlyOnly, List<CopyHolding> copies) {}

    List<TitleSummary> searchTitles(String keyword, DocType docType);
    TitleHoldings titleHoldings(String titleId);
    List<BookTitle> allTitles();
    Optional<BookTitle> getTitle(String titleId);
    List<BookCopy> copiesOf(String titleId);
    Optional<BookCopy> getCopy(long copyId);
    Optional<BookCopy> findCopyByBarcode(String barcode);
    BookTitle titleOfCopy(long copyId);
    ShelfLocation location(String locationId);

    /** Giữ độc quyền 1 bản Sẵn sàng, cho mượn về của đầu sách; phải gọi trong giao dịch (UC-07 BR 04). */
    Optional<BookCopy> lockAvailableCopy(String titleId);
    /** Khóa một bản sách để kiểm tra lại lần cuối khi lập phiếu (UC-04 BR 05). */
    BookCopy lockCopy(long copyId);
    void updateCopyStatus(long copyId, CopyStatus status);

    // ----- UC-02: quản lý đầu sách, bản sách, vị trí (Nhân viên) -----
    record TitleDetail(BookTitle title, List<CopyDetail> copies) {}
    record CopyDetail(BookCopy copy, ShelfLocation location, String statusLabel) {}

    List<TitleDetail> manageList(String keyword);
    List<ShelfLocation> locations();
    BookTitle saveTitle(BookTitle t, boolean isNew, vn.edu.library.shared.common.Actor by);
    BookCopy addCopy(String titleId, String barcode, String locationId, UsageMode usage, vn.edu.library.shared.common.Actor by);
    BookCopy addCopy(String titleId, String barcode, String locationId, UsageMode usage, CopyStatus initialStatus, vn.edu.library.shared.common.Actor by);
    /** Đổi vị trí, chế độ sử dụng hoặc ghi nhận hư hỏng/mất. Bản đã phát sinh giao dịch không bị xóa (UC-02). */
    void manageCopy(long copyId, String locationId, UsageMode usage, CopyStatus status, vn.edu.library.shared.common.Actor by);
    ShelfLocation addLocation(ShelfLocation l, vn.edu.library.shared.common.Actor by);
}
