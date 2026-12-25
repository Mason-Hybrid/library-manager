package vn.edu.library.modules.reader.service;

import java.time.Clock;
import java.time.LocalDate;
import java.util.Optional;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import vn.edu.library.modules.reader.domain.CardStatus;
import vn.edu.library.modules.reader.domain.Reader;
import vn.edu.library.modules.reader.domain.ReaderRepository;
import vn.edu.library.shared.common.Codes;

@Service
class ReaderService implements IReaderService {
    private final ReaderRepository repo;
    private final Clock clock;
    private final vn.edu.library.modules.history.service.IHistoryAuditService audit;

    ReaderService(ReaderRepository repo, Clock clock, vn.edu.library.modules.history.service.IHistoryAuditService audit) {
        this.repo = repo; this.clock = clock; this.audit = audit;
    }

    private static Reader validate(Reader r) {
        if (r.readerCode() == null || r.readerCode().isBlank()) throw new vn.edu.library.shared.exception.BusinessException("INVALID", "Vui lòng nhập mã độc giả.");
        if (r.fullName() == null || r.fullName().isBlank()) throw new vn.edu.library.shared.exception.BusinessException("INVALID", "Vui lòng nhập họ tên.");
        if (r.readerGroup() == null || r.cardStatus() == null || r.cardExpiry() == null)
            throw new vn.edu.library.shared.exception.BusinessException("INVALID", "Vui lòng chọn nhóm độc giả, trạng thái thẻ và ngày hết hạn thẻ.");
        if (r.email() != null && !r.email().isBlank() && !r.email().matches("^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$"))
            throw new vn.edu.library.shared.exception.BusinessException("INVALID", "Email không hợp lệ.");
        return new Reader(r.readerId(), r.readerCode().trim().toUpperCase(), r.fullName().trim(),
                r.email() == null || r.email().isBlank() ? null : r.email().trim(), r.readerGroup(), r.cardStatus(), r.cardExpiry());
    }

    @Override
    public java.util.List<Reader> search(String keyword) { return repo.search(keyword); }

    @Override
    @Transactional
    public Reader create(Reader r, vn.edu.library.shared.common.Actor by) {
        var c = validate(r);
        if (repo.findByCode(c.readerCode()).isPresent())
            throw new vn.edu.library.shared.exception.BusinessException("DUPLICATE", "Mã độc giả " + c.readerCode() + " đã tồn tại.");
        var saved = repo.insert(c);
        audit.recordAudit(by.accountId(), "CREATE_READER", "reader", saved.readerCode(), by.ip());
        return saved;
    }

    @Override
    @Transactional
    public Reader update(Reader r, vn.edu.library.shared.common.Actor by) {
        var old = repo.lock(r.readerId()).orElseThrow(() -> new vn.edu.library.shared.exception.BusinessException("NOT_FOUND", "Không tìm thấy độc giả."));
        var c = validate(new Reader(old.readerId(), old.readerCode(), r.fullName(), r.email(), r.readerGroup(), r.cardStatus(), r.cardExpiry()));
        repo.update(c);
        audit.recordAudit(by.accountId(), "UPDATE_READER:" + c.cardStatus(), "reader", c.readerCode(), by.ip());
        return c;
    }

    @Override
    public Optional<Reader> findByCode(String code) {
        return code == null || code.isBlank() ? Optional.empty() : repo.findByCode(code.trim());
    }

    @Override
    public Reader get(long readerId) { return repo.findById(readerId).orElseThrow(); }

    @Override
    public boolean checkCardStatus(Reader r) {
        return r.cardStatus() == CardStatus.ACTIVE && !r.cardExpiry().isBefore(LocalDate.now(clock.withZone(Codes.ZONE)));
    }

    @Override
    @Transactional(propagation = Propagation.MANDATORY)
    public Reader lock(long readerId) { return repo.lock(readerId).orElseThrow(); }
}
