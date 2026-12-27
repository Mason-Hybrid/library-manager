package vn.edu.library.shared.exception;

import java.util.Map;

/** Danh mục thông báo cho người dùng, giữ nguyên nội dung Bảng 3.12. */
public final class Messages {
    private Messages() {}

    private static final Map<Integer, String> TEXT = Map.ofEntries(
        Map.entry(1, "Đầu sách không tồn tại hoặc đã ngừng lưu hành. Vui lòng kiểm tra lại danh mục."),
        Map.entry(2, "Tài liệu này chỉ phục vụ đọc tại chỗ, không hỗ trợ đặt mượn về."),
        Map.entry(3, "Thẻ thư viện của bạn không còn hiệu lực hoặc đang bị khóa. Vui lòng liên hệ quầy thư viện."),
        Map.entry(4, "Bạn đang mượn hoặc đã có phiếu đặt mượn còn hiệu lực cho đầu sách này."),
        Map.entry(5, "Bạn đang có tài liệu quá hạn chưa trả. Vui lòng trả sách tại quầy trước khi đặt mượn mới."),
        Map.entry(6, "Bạn đã đạt hạn mức tối đa ({X} cuốn) cho nhóm tài liệu này. Vui lòng trả bớt hoặc hủy phiếu đặt mượn cũ."),
        Map.entry(7, "Đầu sách hiện đã hết bản sách có thể đặt mượn. Vui lòng thử lại khi có bản sách được trả."),
        Map.entry(8, "Hệ thống đang bận hoặc gặp sự cố kết nối. Yêu cầu chưa được ghi nhận, vui lòng thử lại sau ít phút."),
        Map.entry(9, "Đặt mượn thành công! Mã phiếu: {MA_PHIEU}. Vui lòng đến {QUAY} trước {HAN_GIU} để làm thủ tục nhận tài liệu."),
        Map.entry(10, "Hủy phiếu đặt mượn thành công."),
        Map.entry(11, "Không thể hủy vì phiếu đặt mượn đã được nhận sách, đã hủy hoặc đã hết hạn."),
        Map.entry(12, "Không tìm thấy thông tin độc giả. Vui lòng kiểm tra lại mã thẻ."),
        Map.entry(13, "Thẻ độc giả đã hết hạn hoặc đang bị khóa. Không thể lập phiếu mượn."),
        Map.entry(14, "Độc giả đang có tài liệu quá hạn chưa trả. Vui lòng trả sách trước khi lập phiếu mới."),
        Map.entry(15, "Mã bản sách không tồn tại hoặc đã có trong danh sách hiện tại."),
        Map.entry(16, "Bản sách này chỉ phục vụ đọc tại chỗ, không được mượn về."),
        Map.entry(17, "Bản sách {MA_BAN} hiện đang ở trạng thái {TRANG_THAI} hoặc phiếu đặt mượn đã hết hạn giữ sách, không thể lập mượn."),
        Map.entry(18, "Độc giả đang mượn hoặc đã giữ một bản sách khác của cùng đầu sách này."),
        Map.entry(19, "Số lượng vượt quá hạn mức cho phép ({X} cuốn) của nhóm {NHOM}."),
        Map.entry(20, "Vui lòng thêm ít nhất 01 bản sách hợp lệ trước khi xác nhận."),
        Map.entry(21, "Bản sách {MA_BAN} vừa thay đổi trạng thái. Giao dịch đã hủy; vui lòng gỡ bản sách này khỏi danh sách để xác nhận lại các bản sách còn lại."),
        Map.entry(22, "Không thể hoàn tất lập phiếu do sự cố kết nối hoặc hệ thống. Dữ liệu chưa bị thay đổi, vui lòng thử lại."),
        Map.entry(23, "Lập phiếu mượn thành công! Mã phiếu: {MA_PHIEU}. Hạn trả: {HAN_TRA}.")
    );

    public static String code(int n) {
        return String.format("MSG %02d", n);
    }

    public static String text(int n, Map<String, ?> args) {
        String s = TEXT.get(n);
        for (var e : args.entrySet()) {
            s = s.replace("{" + e.getKey() + "}", String.valueOf(e.getValue()));
        }
        return s;
    }
}
