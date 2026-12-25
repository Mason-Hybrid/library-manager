package vn.edu.library.modules.reader.service;

import java.util.Optional;
import vn.edu.library.modules.reader.domain.Reader;

/** Giao diện dịch vụ công khai của thành phần Quản lý độc giả (Bảng 3.14). */
public interface IReaderService {
    Optional<Reader> findByCode(String code);
    Reader get(long readerId);
    /** Thẻ Hoạt động và còn hạn mới được mượn hoặc đặt (Bảng 3.24). */
    boolean checkCardStatus(Reader reader);
    /** Khóa dòng độc giả để các yêu cầu của cùng một người xếp hàng (chặn bấm đặt hai lần). */
    Reader lock(long readerId);

    // ----- UC-03: quản lý hồ sơ độc giả (Nhân viên); chỉ thu thập thông tin tối thiểu -----
    java.util.List<Reader> search(String keyword);
    Reader create(Reader r, vn.edu.library.shared.common.Actor by);
    Reader update(Reader r, vn.edu.library.shared.common.Actor by);
}
