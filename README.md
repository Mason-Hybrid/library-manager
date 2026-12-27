# Hệ thống quản lý thư viện đại học – Nhóm 8

Mã nguồn cài đặt các chức năng cốt lõi theo báo cáo "Kiến trúc và thiết kế phần mềm" của nhóm 8 (bản bám sát).
Kiến trúc đúng như Chương 3: nguyên khối chia mô-đun kết hợp phân tầng; React + TailwindCSS, Spring Boot,
PostgreSQL 16, Nginx, Docker Compose.

## Chức năng đã làm

| Ca sử dụng | Nội dung | Màn hình |
|---|---|---|
| UC-01 | Tra cứu có dấu và không dấu, số bản còn mượn được, vị trí kho – phòng – giá | Tra cứu |
| UC-07 | Đặt mượn (BR 01–07, MSG 01–11), giữ sách 24 giờ, hủy phiếu, Bộ lập lịch tự hủy phiếu quá hạn mỗi 15 phút | Xác nhận đặt mượn, Sách của tôi |
| UC-04 | Lập phiếu mượn tại quầy (BR 01–07, MSG 12–23), nhận sách từ phiếu đặt, cả lượt lưu hết hoặc hủy hết | Lập phiếu mượn |
| UC-05 | Ghi nhận trả: bình thường, hư hỏng, mất | Trả và gia hạn |
| UC-06 | Gia hạn tại quầy và trực tuyến: thẻ còn hiệu lực, chưa quá số lần gia hạn tối đa, đầu sách không có phiếu đặt đang giữ chỗ; số ngày gia hạn theo Bảng 1.5 (giáo trình 30, tham khảo 7) | Trả và gia hạn, Sách của tôi |
| UC-02 | Thêm, sửa đầu sách; thêm bản sách, đổi vị trí, chế độ sử dụng, ghi nhận hư hỏng, mất; thêm vị trí. Không xóa; bản đang giữ chỗ hoặc đang mượn chỉ được đổi vị trí | Sách và bản sách |
| UC-03 | Tìm, thêm, sửa độc giả: nhóm, trạng thái thẻ, ngày hết hạn; mã độc giả không trùng | Độc giả |
| UC-08 | Lịch sử chỉ thêm, đối soát số bản, danh sách quá hạn, lịch sử cá nhân | Lịch sử và đối soát, Sách của tôi |
| UC-09 | Quy định mượn trả có phiên bản, bật/tắt chặn khi còn sách quá hạn | Quy định mượn trả |
| UC-12 | Quản trị tạo tài khoản (độc giả gắn với hồ sơ độc giả), đổi vai trò, khóa/mở khóa, đặt lại mật khẩu; không tự khóa hay tự đổi vai trò của mình; xem nhật ký kiểm toán | Tài khoản |
| UC-11 | Kiểm tra 6 tiêu chí chất lượng dữ liệu và nhập tệp CSV cũ (đầu sách, bản sách, độc giả), tải mẫu và báo cáo lỗi, lưu lịch sử nhập và ghi nhật ký kiểm toán | Nhập dữ liệu cũ |
| (FR-08) | Trang tổng quan cho Nhân viên và Quản lý: số bản theo trạng thái, phiếu quá hạn, giao dịch gần nhất, kết quả đối soát | Tổng quan |
| UC-10 | Đăng nhập, đăng xuất, 4 vai trò, mật khẩu băm bcrypt, phiên hết hạn sau 30 phút không thao tác, nhật ký đăng nhập | Đăng nhập |
| AI | Trợ lý AI (Google Gemini 3.5 Flash-Lite + RAG dữ liệu PostgreSQL thật, có chế độ dự phòng cục bộ): gợi ý sách còn bản, giải đáp quy định mượn trả, kiểm tra phiếu cá nhân và gợi ý phân loại đầu sách khi biên mục | Trợ lý AI (`/tro-ly-ai`), Sách và bản sách |

Mọi thao tác quản lý ở UC-02, UC-03, UC-09, UC-11, UC-12 đều ghi nhật ký kiểm toán (người làm, thời điểm, địa chỉ IP).

Chưa làm: chưa đọc trực tiếp tệp Excel nhị phân (.xlsx, hiện nhập qua CSV xuất từ Excel), chưa cài Uptime Kuma và mã hóa bản sao lưu ngoài máy chủ.

## Trợ lý AI (Google Gemini 3.5 Flash-Lite + RAG)

- Mô-đun `modules/assistant/` chỉ đọc dữ liệu qua các giao diện công khai (`ICatalogService`, `IBorrowingPolicyService`, `ICirculationService`, `IReservationService`), không tạo phụ thuộc vòng.
- API:
  + `GET /api/assistant/status`: trả trạng thái kết nối Gemini hay chế độ dự phòng cục bộ.
  + `POST /api/assistant/chat`: nhận câu hỏi và lịch sử 6 lượt gần nhất; đối chiếu danh mục sách, số bản còn lại, vị trí giá sách, quy định mượn trả và phiếu cá nhân (nếu đã đăng nhập). Mọi mã `titleId` do AI đề xuất đều được lọc kiểm tra lại với PostgreSQL trước khi hiển thị.
  + `POST /api/assistant/suggest-title` (`LIBRARIAN`, `MANAGER`, `ADMIN`): gợi ý loại tài liệu (`TEXTBOOK`/`REFERENCE`), tóm tắt, từ khóa và vị trí kệ thật khi thêm/sửa đầu sách.
- Cấu hình qua biến môi trường: `GEMINI_API_KEY` (tạo miễn phí tại Google AI Studio) và `GEMINI_MODEL` (mặc định `gemini-3.5-flash-lite`). Nếu chưa cấu hình hoặc kết nối Gemini gián đoạn, hệ thống tự chuyển sang `LocalLibraryAdvisor` trên dữ liệu thật.

## Triển khai công khai trên Render.com

Repository đã có sẵn `Dockerfile.render` (đóng gói chung React build + Spring Boot trong 1 container) và `render.yaml` (Blueprint gồm PostgreSQL 16 miễn phí + Web Service có HTTPS tự động và healthcheck `/actuator/health`).

1. Đẩy mã nguồn lên GitHub `Mason-Hybrid/library-manager`.
2. Trên Render.com chọn **New > Blueprint**, trỏ tới repository này.
3. Nhập biến bí mật `GEMINI_API_KEY` (tùy chọn) và nhấn **Apply**.
4. Sau khi triển khai xong, Render cấp sẵn URL HTTPS công khai; Flyway tự chạy migration `V1` đến `V6` và nạp dữ liệu mẫu.

## Chống cấp trùng bản sách cuối (NFR-CONS-01)

Ba lớp, đúng mục 3.4.4 và 3.5.2:

1. Toàn bộ đặt mượn chạy trong một giao dịch ở mức READ COMMITTED (`ReservationService.place`).
2. Khóa dòng `SELECT … FOR UPDATE` trên bản sách Sẵn sàng, cho mượn về đầu tiên (`JdbcCatalogRepository.lockFirstAvailable`).
   Thời gian chờ khóa 3 giây (`lock_timeout`), quá thì hoàn tác và trả MSG 08 / MSG 22.
3. Chỉ mục duy nhất có điều kiện `ux_reservation_active_copy` và `ux_loan_active_copy` (V1__schema.sql): kể cả khi mã xử lý
   có lỗi, cơ sở dữ liệu vẫn từ chối bản ghi thứ hai cho cùng một bản sách.

Thứ tự khóa thống nhất mọi nơi (độc giả → bản sách → phiếu đặt) để tránh khóa chết giữa đặt trực tuyến, lập phiếu tại quầy
và Bộ lập lịch.

## Cấu trúc mã nguồn

Theo mục 3.4.3: mô-đun trước, tầng sau.

```
backend/src/main/java/vn/edu/library/
  modules/
    catalog/      Danh mục và kho sách     ICatalogService
    reader/       Quản lý độc giả          IReaderService
    circulation/  Lưu hành                 ICirculationService
    reservation/  Đặt mượn (+ scheduler)   IReservationService
    policy/       Quy định mượn trả        IBorrowingPolicyService
    history/      Lịch sử và nhật ký       IHistoryAuditService
    auth/         Xác thực và phân quyền   IAuthService
    migration/    Nhập dữ liệu CSV cũ      IMigrationService (MigrationImporter)
    assistant/    Trợ lý AI (Gemini + RAG) ILibraryAssistantService
  shared/         thông báo MSG 01–23, xử lý lỗi, cấu hình
backend/src/main/resources/db/migration/   V1 lược đồ (Bảng 3.25), V2 dữ liệu mẫu, V3 số ngày gia hạn, V4 thêm 2 phiếu quá hạn, V5 ràng buộc nhất quán, V6 lịch sử nhập dữ liệu
frontend/src/pages/                        các màn hình ở Bảng 3.26
```

Mỗi mô-đun có `controller` (giao diện lập trình), `service` (giao diện I…Service và lớp hiện thực, quản lý giao dịch),
`domain` (thực thể, trạng thái, giao diện kho dữ liệu, không phụ thuộc Spring) và `repository` (câu lệnh SQL).
Mô-đun chỉ gọi nhau qua I…Service. Đặt mượn cần biết độc giả đang mượn gì nhưng không được gọi Lưu hành (Bảng 3.4),
nên Đặt mượn khai báo cổng `ReaderLoanQuery` và Lưu hành hiện thực cổng này; phụ thuộc vẫn một chiều.

## Chạy bằng Docker (khuyến nghị)

Cần Docker và Docker Compose.

```bash
cp .env.example .env      # đổi mật khẩu cơ sở dữ liệu
docker compose up -d --build
```

Mở http://localhost:8088. Lần đầu mất vài phút để tải thư viện và dựng ảnh.

Tài khoản mẫu, mật khẩu đều là `matkhau123`:

| Tài khoản | Vai trò | Dùng để thử |
|---|---|---|
| sv001 | Độc giả | đang giữ 1 phiếu đặt "Cơ sở dữ liệu" (MSG 04, nhận sách tại quầy) |
| sv002 | Độc giả | thẻ bị khóa (MSG 03, MSG 13); đang giữ 1 sách quá hạn |
| sv003 | Độc giả | có 2 sách quá hạn (MSG 05, MSG 14) |
| sv004 | Độc giả | đã đủ 5 sách tham khảo (MSG 06, MSG 19) |
| sv005 | Độc giả | chưa mượn gì |
| gv001 | Độc giả (giảng viên) | hạn mức giảng viên |
| thuthu01 | Nhân viên | lập phiếu mượn, trả và gia hạn, quản lý sách, độc giả, đối soát |
| quanly01 | Quản lý | cấu hình quy định, đối soát, tổng quan |
| quantri01 | Quản trị | tài khoản, phân quyền, nhật ký kiểm toán |

Đầu sách "Kiến trúc và thiết kế phần mềm" chỉ có 1 bản cho mượn về (bản còn lại đọc tại chỗ), dùng để thử bản sách cuối.
"Mạng máy tính" đã hết bản (MSG 07). "Từ điển thuật ngữ…" chỉ đọc tại chỗ (MSG 02). Tên sách, tác giả, độc giả
là dữ liệu mẫu; quy định mẫu lấy theo Bảng 1.5.

Sao lưu và phục hồi: `scripts/backup.sh` (đặt cron 01:00) và `scripts/restore.sh`.

## Chạy khi phát triển

```bash
# PostgreSQL 16 có sẵn tiện ích unaccent, pg_trgm, pgcrypto; tạo CSDL thuvien, người dùng thuvien/thuvien
cd backend && mvn spring-boot:run          # cổng 8080, Flyway tự tạo bảng và dữ liệu mẫu
cd frontend && npm install && npm run dev  # cổng 5173, /api chuyển sang 8080
```

## Kiểm thử

```bash
cd backend && mvn test     # cần Docker: Testcontainers dựng PostgreSQL 16 thật
```

30 ca, chạy trên PostgreSQL 16 thật, mỗi ca bắt đầu từ dữ liệu mẫu sạch:

- `FunctionalTestCasesIT`: TC-01 đến TC-16 của Bảng 5.2, thêm 3 ca kiểm tra lịch sử chỉ thêm, chỉ mục duy nhất và đối soát.
- `ConcurrencyIT`: cách chạy ở mục 5.2.2. 20 luồng cùng chờ một tín hiệu rồi đặt bản sách cuối, lặp 100 lượt, đối soát
  dữ liệu sau mỗi lượt. Thêm ca đặt trực tuyến và lập phiếu tại quầy cùng lúc cho cùng một bản, 50 lượt.
- `ManagementFeaturesIT`: gia hạn (UC-06), quản lý sách (UC-02), độc giả (UC-03), tài khoản (UC-12).
- `SecurityIT`: truy cập trái quyền bị từ chối, mật khẩu chỉ lưu dạng băm, đăng nhập có nhật ký, đặt mượn qua API.
- `ImportAndHoldingsIT` (bổ sung sau lần chạy 16/12/2026): kiểm tra API chi tiết bản sách (`/api/titles/{id}/holdings`), quy định công khai (`/api/policies/public`), phân quyền và 6 bước kiểm tra của UC-11, lịch sử nhập dữ liệu chỉ thêm mới.

Kết quả lần chạy ngày 16/12/2026 (30 ca trước khi thêm `ImportAndHoldingsIT`) xem ở `docs/ket-qua-kiem-thu.md`.

## Những điểm khác hoặc thêm so với báo cáo

- Bảng `shelf_location` thêm cột `pickup_counter` (quầy nhận sách, cần cho BR 01 và MSG 09).
- Bảng `book_title` thêm cột `active` (đầu sách ngừng lưu hành, MSG 01).
- Thêm bảng `system_setting` cho công tắc "chặn khi còn sách quá hạn" (MSG 05, MSG 14), vì Bảng 3.25 không có chỗ lưu.
- Bảng `transaction_history` thêm `reader_code`, `barcode`, `performed_by`: lưu ảnh chụp mã lúc ghi để mô-đun Lịch sử
  tra cứu mà không đọc bảng của mô-đun khác (quy tắc 3, mục 3.4.3), và để ghi người thực hiện như mục 1.5 yêu cầu.
- Bảng `user_account` thêm `display_name`.
- Bảng `borrowing_policy` thêm `renew_days` (V3): Bảng 1.5 có số ngày gia hạn nhưng Bảng 3.25 không có cột lưu.
- Khóa tài khoản hoặc đổi vai trò thì phiên đang mở của tài khoản đó bị hủy ngay.
- Phiên đăng nhập lưu trong bộ nhớ ứng dụng; khởi động lại ứng dụng thì mọi người phải đăng nhập lại.
