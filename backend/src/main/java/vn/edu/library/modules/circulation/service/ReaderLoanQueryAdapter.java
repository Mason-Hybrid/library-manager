package vn.edu.library.modules.circulation.service;

import java.time.Clock;
import java.time.OffsetDateTime;
import org.springframework.stereotype.Component;
import vn.edu.library.modules.catalog.domain.DocType;
import vn.edu.library.modules.catalog.service.ICatalogService;
import vn.edu.library.modules.circulation.domain.LoanRepository;
import vn.edu.library.modules.reservation.domain.ReaderLoanQuery;

/** Lưu hành hiện thực cổng truy vấn mà Đặt mượn khai báo (đảo phụ thuộc, không tạo vòng). */
@Component
class ReaderLoanQueryAdapter implements ReaderLoanQuery {
    private final LoanRepository loans;
    private final ICatalogService catalog;
    private final Clock clock;

    ReaderLoanQueryAdapter(LoanRepository loans, ICatalogService catalog, Clock clock) {
        this.loans = loans;
        this.catalog = catalog;
        this.clock = clock;
    }

    @Override
    public boolean hasActiveLoanOfTitle(long readerId, String titleId) {
        return loans.findActiveByReader(readerId).stream().anyMatch(l -> catalog.titleOfCopy(l.copyId()).titleId().equals(titleId));
    }

    @Override
    public int countActiveLoans(long readerId, DocType docType) {
        return (int) loans.findActiveByReader(readerId).stream().filter(l -> catalog.titleOfCopy(l.copyId()).docType() == docType).count();
    }

    @Override
    public boolean hasOverdue(long readerId) {
        var now = OffsetDateTime.now(clock);
        return loans.findActiveByReader(readerId).stream().anyMatch(l -> l.overdueAt(now));
    }
}
