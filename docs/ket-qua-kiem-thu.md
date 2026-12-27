# Kết quả kiểm thử - lần chạy ngày 26/12/2026

Môi trường chạy: Docker Desktop 29.8.2 (Linux containers) trên Windows; ứng dụng Spring Boot (Java 21) và PostgreSQL 16 thật (Testcontainers và Docker Compose); giao diện kiểm thử trực tiếp qua Nginx tại `http://localhost:8088`.
Dữ liệu mẫu: Flyway V1 đến V6 (`13` đầu sách, `30` bản sách: `15` sẵn sàng cho mượn về, `3` chỉ đọc tại chỗ, `1` hư hỏng, `1` đang giữ chỗ, `10` đang mượn gồm `3` phiếu quá hạn; `6` độc giả; `9` tài khoản).

Lưu ý khắc phục lỗi phát hiện trong lần chạy này: Trước khi chạy được bộ kiểm thử và khởi động container backend, hệ thống báo lỗi vòng phụ thuộc bean Spring Boot (`BeanCurrentlyInCreationException`): `CatalogService` gọi `CopyHoldingsQueryAdapter`, lớp này gọi `IReservationService`, trong khi `ReservationService` lại gọi `ICatalogService`. Nhóm đã tách cổng đọc `IReservationHoldQuery` (hiện thực bởi `ReservationHoldQueryService` chỉ phụ thuộc `ReservationRepository`) trong mô-đun `reservation` và chuyển `CopyHoldingsQueryAdapter` sang dùng cổng này. Đồ thị phụ thuộc trở lại một chiều hoàn toàn, không dùng `@Lazy` và không bật `allow-circular-references`.

Tổng kết kiểm thử tích hợp Backend (`mvn -B test`): `38` ca, `38` đạt, `0` lỗi, `0` bỏ qua (tổng thời gian 05:56 phút):
- `FunctionalTestCasesIT`: `23/23` đạt (70,60 giây).
- `ConcurrencyIT`: `3/3` đạt (164,7 giây).
- `ManagementFeaturesIT`: `6/6` đạt (19,70 giây).
- `ImportAndHoldingsIT`: `3/3` đạt (15,03 giây).
- `SecurityIT`: `3/3` đạt (10,21 giây).

## Bảng 5.2 - Ca kiểm thử chức năng

| Mã | Tình huống | Kết quả mong đợi | Kết quả (26/12/2026) |
|---|---|---|---|
| TC-01 | Tra cứu "kien truc" (không dấu) | Hiện "Kiến trúc...", đúng số bản và vị trí | Đạt: 1 đầu sách T01, còn 1 bản, giá GT-A01; tìm "đặng thị" và "dang thi" cùng trả T04 |
| TC-02 | Đặt mượn khi còn bản, đủ điều kiện | MSG 09; 1 bản sang Đang giữ chỗ; có phiếu đặt và 1 dòng lịch sử | Đạt (Backend + E2E sv005 đặt T01 nhận MSG 09) |
| TC-03 | Đặt mượn khi thẻ bị khóa | MSG 03; dữ liệu không đổi | Đạt (Backend + E2E sv002 đặt T02 nhận MSG 03) |
| TC-04 | Đặt mượn khi đang giữ một bản của cùng đầu sách | MSG 04 | Đạt |
| TC-05 | Đặt mượn khi đã đạt hạn mức | MSG 06 | Đạt |
| TC-06 | Đặt mượn khi đầu sách hết bản cho mượn về | MSG 07 | Đạt |
| TC-07 | Hủy phiếu đang giữ chỗ; bấm hủy lần hai | Lần 1: MSG 10, bản về Sẵn sàng; lần 2: MSG 11 | Đạt |
| TC-08 | Phiếu quá thời hạn giữ sách, Bộ lập lịch chạy | Phiếu Hết hạn; bản về Sẵn sàng; có dòng lịch sử | Đạt (lùi hạn nhận về quá khứ rồi gọi `expireOverdueHolds`) |
| TC-09 | Lập phiếu với mã độc giả không tồn tại | MSG 12 | Đạt |
| TC-10 | Thêm bản chỉ đọc tại chỗ | MSG 16 | Đạt |
| TC-11 | Thêm bản vượt hạn mức | MSG 19 | Đạt |
| TC-12 | Xác nhận khi danh sách trống | MSG 20 | Đạt |
| TC-13 | Lập phiếu cho bản vừa bị đặt trực tuyến | MSG 21; không bản nào trong lượt đổi trạng thái | Đạt |
| TC-14 | Lập phiếu từ phiếu đặt của chính độc giả | MSG 23; bản Đang mượn; phiếu đặt Đã nhận sách | Đạt (Backend + E2E thuthu01 lập phiếu cho SV001 từ PD0001) |
| TC-15 | Trả sách với tình trạng hư hỏng | Phiếu đóng; bản Hư hỏng; có dòng lịch sử | Đạt |
| TC-16 | Đổi quy định, sau đó lập phiếu mới | Phiếu mới dùng phiên bản mới; phiếu cũ giữ phiên bản cũ | Đạt (phiếu mới v2 hạn 90 ngày; phiếu cũ giữ v1) |

## Ca bổ sung đã chạy đạt

- `FunctionalTestCasesIT` (7 ca thêm): trigger từ chối sửa/xóa `transaction_history`; chỉ mục duy nhất có điều kiện chặn phiếu đặt thứ hai; đối soát khớp sau giao dịch; thoát ký tự `%` khi tìm kiếm; kiểm tra `MSG 01`, `MSG 02`, `MSG 05`; phiếu đặt hết hạn tại quầy trả `MSG 17` và giải phóng bản sách; phiếu quá `expires_at` chưa quét không chặn đặt lại/gia hạn.
- `ManagementFeaturesIT` (6/6 đạt): gia hạn trực tuyến (UC-06), chặn gia hạn phiếu người khác/đầu sách đang có phiếu đặt/quá hạn, thêm/sửa đầu sách và bản sách (UC-02), thêm/khóa độc giả (UC-03), tạo/khóa tài khoản và phân quyền Quản trị (UC-12).
- `ImportAndHoldingsIT` (3/3 đạt): API `/api/titles/{id}/holdings` và `/api/policies/public`; phân quyền UC-11 chỉ cho Quản trị; kiểm tra 6 tiêu chí CSV, từ chối khi còn lỗi, nạp một phần khi `skipInvalid=true`, trigger chỉ thêm trên `import_log`.
- `SecurityIT` (3/3 đạt): phân quyền 4 vai trò (401/403), mật khẩu băm bcrypt, ghi nhật ký đăng nhập đúng/sai, đặt mượn qua REST API trả `MSG 09` rồi `MSG 04`.

## Kết quả kiểm thử E2E trên trình duyệt thật (Chrome qua Nginx)

Đã kiểm thử trực tiếp trên `http://localhost:8088` (không có thanh "Mô phỏng cục bộ", dữ liệu lưu thật trong PostgreSQL 16) và chụp đủ 19 ảnh màn hình tại `docs/anh-man-hinh/`:
- Tra cứu máy tính (`01_tra_cuu.png`), hộp thoại chi tiết bản sách T01 (`02_chi_tiet_dau_sach.png`), tra cứu điện thoại 390x844 (`03_tra_cuu_dien_thoai.png`).
- Đăng nhập (`04_dang_nhap.png`), quy định công khai (`05_quy_dinh_cong_khai.png`), xác nhận đặt mượn (`06_xac_nhan_dat_muon.png`), đặt mượn thành công MSG 09 (`07_dat_muon_thanh_cong.png`), chặn thẻ khóa MSG 03 (`08_msg03_the_khoa.png`), Sách của tôi (`09_sach_cua_toi.png`).
- Tổng quan thư viện (`10_tong_quan.png`), lập phiếu từ phiếu đặt (`11_lap_phieu_danh_sach.png`, `12_lap_phieu_thanh_cong.png`), trả sách và gia hạn (`13_tra_sach_gia_han.png`), quản lý sách và bản sách (`14_quan_ly_sach.png`), độc giả (`15_doc_gia.png`).
- Lịch sử và đối soát (`16_lich_su_doi_soat.png`), cấu hình quy định (`17_quy_dinh.png`), tài khoản và phân quyền (`18_tai_khoan.png`), kiểm tra và nhập dữ liệu cũ UC-11 (`19_nhap_du_lieu_cu.png`).
- Kiểm tra thao tác bổ sung: `sv004` gia hạn trực tuyến thành công; `quantri01` nạp tệp CSV mẫu hợp lệ (3 đầu sách T14-T16) thành công.

## Bảng 5.3 - Yêu cầu phi chức năng đã đo được ngày 26/12/2026

| Yêu cầu | Cách làm | Kết quả |
|---|---|---|
| NFR-CONS-01 / QAS-04 | 20 luồng chờ cùng tín hiệu đặt T01 (1 bản), lặp 100 lượt; 50 lượt tranh chấp quầy - trực tuyến; 2 luồng gia hạn lặp cùng phiếu | Đạt: 100/100 lượt đặt đồng thời đúng (0 cấp trùng, 2.000 yêu cầu, p95 = 230 ms, tối đa = 378 ms); 50/50 lượt quầy - trực tuyến đúng 1 bên thành công (bên quầy thắng 50/50); gia hạn đồng thời đúng 1/2 thành công |
| NFR-PERF-01 / QAS-01 | Đo mẫu 50 yêu cầu `GET /api/titles?q=kien+truc` qua Nginx trên dữ liệu mẫu (13 đầu sách, 30 bản) | Đo mẫu: min = 12,7 ms, p50 = 23,9 ms, p95 = 38,5 ms, tối đa = 955,0 ms. Chưa đo trên 50.000 bản và 100 phiên đồng thời |
| NFR-PERF-02 / QAS-06 | Chưa chạy kiểm thử tải hỗn hợp 80/10/10 ở 100 phiên | Chưa đo ở quy mô mục tiêu (tham khảo thời gian giao dịch trong cùng tiến trình QAS-04: p95 = 230 ms) |
| NFR-SCAL-01 / QAS-03 | Chưa chạy tăng tải 30/100/250 phiên trên máy chủ mục tiêu | Chưa đo |
| NFR-AVAIL-01 / QAS-02 | Khởi động lại container backend (`docker restart`), kiểm tra lại `/api/titles` và đối soát | Đạt mức khởi động lại container: phục hồi HTTP 200 sau 7,18 giây, đối soát khớp 13/13 đầu sách. Chưa diễn tập tắt cưỡng bức phần cứng và chưa đo 99% giờ làm việc |
| NFR-RELI-01 | Chạy `pg_dump` (định dạng custom) và `pg_restore` sang CSDL tạm `thuvien_restore_test`, đối chiếu 8 bảng chính | Đạt mức CSDL mẫu: 1,56 giây, tệp dump 45.567 byte, 8/8 bảng khớp 100% (16 đầu sách sau E2E, 30 bản sách, 6 độc giả, 11 phiếu mượn, 2 phiếu đặt, 14 lịch sử, 9 tài khoản, 1 nhật ký nhập). Chưa diễn tập phục hồi trên máy chủ khác |
| NFR-MAINT-01 / QAS-05 | Chạy hồi quy TC-16 và toàn bộ 38 ca sau khi tách cổng `IReservationHoldQuery` | Đạt: 38/38 ca hồi quy đạt; đổi quy định qua dữ liệu phiên bản không sửa tầng giao diện/dữ liệu |
| NFR-SEC-01 | `SecurityIT` + `ManagementFeaturesIT` + `ImportAndHoldingsIT` | Đạt: 100% truy cập trái quyền trả 401/403; mật khẩu chỉ lưu dạng băm bcrypt; thao tác nhạy cảm có nhật ký kiểm toán |
| NFR-USAB-01 | Cần thử nghiệm 5 nhân viên thư viện thực tế sau 30 phút hướng dẫn | Chưa đo |

## Kiểm thử bổ sung bằng MCP ngày 27/12/2026

Chạy trên ứng dụng thật tại `http://localhost:8088` (Docker Compose: Nginx 1.27.5, Spring Boot 3.4.5, PostgreSQL 16). Chi tiết cách cài, cách chạy và tệp kết quả ở `docs/kiem-thu-mcp/README.md`.

- Postman/Newman: bộ sưu tập gồm 18 yêu cầu và 44 kiểm chứng, đạt 44/44, 0 lỗi; thời gian chạy 2,4 giây; phản hồi trung bình 44 ms. Bao phủ TC-01, TC-02, TC-03, TC-04, TC-07, TC-10 và các ca phân quyền 401/403. Ảnh báo cáo: `docs/kiem-thu-mcp/postman/bao-cao-newman.png`.
- ZAP MCP (add-on MCP Integration 0.5.0, ZAP 2.17.0): spider 100%, passive scan 7 bản ghi, không chạy active scan. 7 nhóm cảnh báo: 1 cao (`nginx Version with Known Vulnerabilities`), 3 trung bình (thiếu `X-Frame-Options`, thiếu `Content-Security-Policy`, thiếu `Sub Resource Integrity`), 2 thấp (lộ phiên bản qua header `Server`, thiếu `X-Content-Type-Options`), 1 thông tin. Đây là cảnh báo cấu hình Nginx, không phải lỗi chức năng. Ảnh báo cáo: `docs/kiem-thu-mcp/zap/zap-report.png`.
- Playwright MCP (Chrome thật, 1440x900 và 390x844): đi lại các luồng tra cứu, đăng nhập, đặt mượn MSG 09 (sv005, T01), thẻ khóa MSG 03 (sv002, T02), lập phiếu cho SV001 từ phiếu đặt PD0001 thành công (PM0011), xem các màn hình nhân viên, quản lý, quản trị. Đã chụp lại đủ 19 ảnh màn hình vào `docs/anh-man-hinh/` với giao diện cuối.
- Postman MCP local cần khóa `POSTMAN_API_KEY`; chưa có khóa nên phần API chạy bằng Newman, trình chạy bộ sưu tập Postman chính thức. Cấu hình MCP mẫu ở `docs/kiem-thu-mcp/cau-hinh-mcp.json`.
