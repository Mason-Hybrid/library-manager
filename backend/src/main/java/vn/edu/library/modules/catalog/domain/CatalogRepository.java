package vn.edu.library.modules.catalog.domain;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface CatalogRepository {
    List<BookTitle> searchTitles(String keyword, DocType docType);
    List<BookTitle> allTitles();
    Optional<BookTitle> findTitle(String titleId);
    List<BookCopy> copiesOf(String titleId);
    List<BookCopy> copiesOfTitles(Collection<String> titleIds);
    Optional<BookCopy> findCopy(long copyId);
    Optional<BookCopy> findCopyByBarcode(String barcode);
    /** SELECT … FOR UPDATE trên bản sách Sẵn sàng, cho mượn về đầu tiên của đầu sách. */
    Optional<BookCopy> lockFirstAvailable(String titleId);
    boolean existsAvailable(String titleId);
    Optional<BookCopy> lockCopy(long copyId);
    void updateStatus(long copyId, CopyStatus status);
    Optional<ShelfLocation> findLocation(String locationId);
    List<ShelfLocation> allLocations();
    List<BookTitle> findTitlesForAdmin(String keyword);
    void insertTitle(BookTitle t);
    void updateTitle(BookTitle t);
    BookCopy insertCopy(String titleId, String barcode, String locationId, UsageMode usage);
    BookCopy insertCopy(String titleId, String barcode, String locationId, UsageMode usage, CopyStatus status);
    void updateCopy(long copyId, String locationId, UsageMode usage, CopyStatus status);
    void insertLocation(ShelfLocation l);
}
