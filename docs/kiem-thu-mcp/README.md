# Kiểm thử bằng MCP - lần chạy ngày 27/12/2026

Ứng dụng chạy thật bằng Docker Compose tại `http://localhost:8088` (Nginx 1.27.5, Spring Boot 3.4.5, PostgreSQL 16). Ba công cụ kiểm thử được cài từ kho chính thức và gọi qua giao thức MCP (Model Context Protocol):

| Công cụ | Nguồn chính thức | Cách cài | Việc đã làm |
|---|---|---|---|
| Playwright MCP | https://github.com/microsoft/playwright-mcp | `npx -y @playwright/mcp@latest --headless --isolated --browser chrome` | Chạy kịch bản giao diện thật trên Chrome, chụp 19 ảnh màn hình vào `docs/anh-man-hinh/` |
| Postman (Newman) | https://github.com/postmanlabs/newman | `npm i -g newman newman-reporter-htmlextra` | Chạy bộ sưu tập Postman 18 yêu cầu, 44 kiểm chứng, xuất báo cáo HTML |
| ZAP MCP | https://github.com/zaproxy/zap-extensions (add-on MCP Integration) | Tải `mcp-alpha-0.5.0.zap` từ GitHub release, đặt vào `C:\Users\FPT\ZAP\plugin`, bật MCP server cổng 8282 | Quét spider và passive scan `http://localhost:8088`, đọc cảnh báo, xuất báo cáo HTML |

Ghi chú về Postman MCP: gói `@postman/postman-mcp-server` (2.15.0) đã được tải về bằng `npx`, nhưng server local bắt buộc biến môi trường `POSTMAN_API_KEY`. Chưa có khóa này nên phần kiểm thử API chạy bằng Newman, trình chạy bộ sưu tập Postman chính thức. Cấu hình MCP mẫu nằm ở `cau-hinh-mcp.json`; cần tạo khóa tại https://postman.postman.co/settings/me/api-keys rồi điền vào `POSTMAN_API_KEY` để dùng đủ công cụ Postman MCP.

## Cách chạy lại

```bash
cd library-manager
docker compose up -d --build

# 1) Postman/Newman: kiểm thử API
newman run docs/kiem-thu-mcp/postman/thu-vien-api.postman_collection.json \
  -r cli,htmlextra,json \
  --reporter-htmlextra-export docs/kiem-thu-mcp/postman/bao-cao-newman.html \
  --reporter-json-export docs/kiem-thu-mcp/postman/ket-qua-newman.json

# 2) ZAP: bật ZAP daemon kèm MCP server (cần JDK 21+ trong PATH)
#    Tải add-on MCP Integration 0.5.0 vào thư mục plugin của ZAP home (C:\Users\FPT\ZAP\plugin)
#    rồi chạy:
zap.bat -daemon -host 127.0.0.1 -port 8090 -dir C:\Users\FPT\ZAP ^
  -config mcp.enabled=true -config mcp.port=8282 ^
  -config mcp.securityKey=<khoa> -config mcp.securityKeyEnabled=true -config mcp.secureOnly=false
```

Playwright MCP và ZAP MCP được gọi bằng một MCP client tạm đặt ngoài dự án, không thêm mã nguồn vào ứng dụng.

## Kết quả Postman/Newman

- 18 yêu cầu, 18 test script, 44 kiểm chứng, 0 lỗi, 0 bỏ qua.
- Thời gian chạy 2,4 giây, thời gian phản hồi trung bình 44 ms (nhỏ nhất 8 ms, lớn nhất 147 ms).
- Bộ sưu tập cần sv005 chưa có phiếu đặt đang giữ chỗ. Nếu vừa chạy kịch bản Playwright demo thì hủy phiếu PD đang giữ của sv005 (trong Sách của tôi) trước khi chạy Newman, vì TC-02 dùng T01.
- Phạm vi: tra cứu có dấu và không dấu (TC-01), chi tiết bản sách, quy định công khai, đăng nhập sai (401), thiếu token (401), độc giả gọi API thủ thư và quản lý (403), quản lý xem quy định (200), đặt mượn thành công MSG 09 (TC-02), đặt trùng MSG 04 (TC-04), thẻ khóa MSG 03 (TC-03), hủy phiếu MSG 10 và hủy lần hai MSG 11 (TC-07).
- Tệp: `postman/bao-cao-newman.html`, `postman/bao-cao-newman.png`, `postman/ket-qua-newman.json`, `postman/thu-vien-api.postman_collection.json`.

## Kết quả ZAP MCP

Công cụ MCP đã gọi: `zap_version` (2.17.0), `zap_start_spider`, `zap_get_spider_status`, `zap_get_passive_scan_status`, đọc tài nguyên `zap://alerts`, `zap_generate_report`.

- Spider chạy hết 100%, passive scan xử lý 7 bản ghi, không chạy active scan để tránh làm thay đổi dữ liệu mẫu.
- 7 nhóm cảnh báo: 1 cao, 3 trung bình, 2 thấp, 1 thông tin.
  - Cao: `nginx Version with Known Vulnerabilities` (1).
  - Trung bình: thiếu header chống clickjacking `X-Frame-Options` (3), thiếu `Content-Security-Policy` (3), thiếu `Sub Resource Integrity` (3).
  - Thấp: lộ phiên bản qua header `Server` (toàn hệ thống), thiếu `X-Content-Type-Options` (toàn hệ thống).
  - Thông tin: nhận diện ứng dụng web hiện đại (3).
- Đây là cảnh báo cấu hình máy chủ web, không phải lỗi chức năng. Muốn xử lý thì thêm header bảo mật trong cấu hình Nginx của frontend.
- Tệp: `zap/zap-report.html`, `zap/zap-report.png`, `zap/zap-alerts-mcp.json`, `zap/zap-mcp-run-log.json`, `zap/zap-mcp-tools.json`.

## Kết quả Playwright MCP

- Kịch bản chạy trên Chrome thật, khung 1440x900 và 390x844, dữ liệu lưu trong PostgreSQL.
- Luồng đã đi qua: tra cứu, mở chi tiết bản sách T01, xem điện thoại; đăng nhập sv005, xem quy định công khai, đặt mượn T01 nhận MSG 09, xem Sách của tôi; sv002 đặt T02 nhận MSG 03; thuthu01 xem tổng quan, lập phiếu cho SV001 từ phiếu đặt PD0001 thành công (PM0011), xem trả sách, quản lý sách, độc giả, lịch sử; quanly01 xem quy định; quantri01 xem tài khoản và nhập dữ liệu cũ.
- Toàn bộ 19 ảnh được chụp lại vào `docs/anh-man-hinh/` với giao diện cuối, thay cho bộ ảnh ngày 26/12.
- Tệp: `playwright/ket-qua-playwright.json`.

## Ảnh chụp kết quả kiểm thử

- `postman/bao-cao-newman.png`: trang tổng kết Newman, 44 kiểm chứng đạt, 0 lỗi.
- `zap/zap-report.png`: trang tổng kết báo cáo ZAP.
- `docs/anh-man-hinh/01_tra_cuu.png` đến `19_nhap_du_lieu_cu.png`: màn hình demo và kết quả từng luồng.
