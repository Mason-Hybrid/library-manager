# Kết quả kiểm thử – lần chạy ngày 16/12/2026

Lệnh: `cd backend && mvn test`. Cơ sở dữ liệu: PostgreSQL 16 thật (Testcontainers), dữ liệu mẫu V2.
Máy chạy: máy ảo phát triển 4 nhân, 15 GB RAM, ứng dụng và cơ sở dữ liệu cùng một máy.
Đây không phải cấu hình 4 vCPU, 8 GB của Bảng 2.17, nên số thời gian dưới đây chỉ để tham khảo.

Tổng: 30 ca, 30 đạt, 0 lỗi (FunctionalTestCasesIT 19, ConcurrencyIT 2, ManagementFeaturesIT 6, SecurityIT 3).

## Bảng 5.2 – ca kiểm thử chức năng

| Mã | Tình huống | Kết quả mong đợi | Kết quả |
|---|---|---|---|
| TC-01 | Tra cứu "kien truc" (không dấu) | Hiện "Kiến trúc…", đúng số bản và vị trí | Đạt: 1 đầu sách, còn 1 bản, giá GT-A01; tìm "dang thi" và "đặng thị" cho cùng kết quả |
| TC-02 | Đặt mượn khi còn bản, đủ điều kiện | MSG 09; 1 bản sang Đang giữ chỗ; có phiếu đặt và 1 dòng lịch sử | Đạt |
| TC-03 | Đặt mượn khi thẻ bị khóa | MSG 03; dữ liệu không đổi | Đạt: số phiếu, số dòng lịch sử, số bản Sẵn sàng không đổi |
| TC-04 | Đặt mượn khi đang giữ một bản của cùng đầu sách | MSG 04 | Đạt |
| TC-05 | Đặt mượn khi đã đạt hạn mức | MSG 06 | Đạt |
| TC-06 | Đặt mượn khi đầu sách hết bản cho mượn về | MSG 07 | Đạt |
| TC-07 | Hủy phiếu đang giữ chỗ; bấm hủy lần hai | Lần 1 MSG 10, bản về Sẵn sàng; lần 2 MSG 11 | Đạt |
| TC-08 | Phiếu quá thời hạn giữ sách, Bộ lập lịch chạy | Phiếu Hết hạn; bản về Sẵn sàng; có dòng lịch sử | Đạt (ca thử lùi hạn nhận về quá khứ rồi gọi expireOverdueHolds) |
| TC-09 | Lập phiếu với mã độc giả không tồn tại | MSG 12 | Đạt |
| TC-10 | Thêm bản chỉ đọc tại chỗ | MSG 16 | Đạt |
| TC-11 | Thêm bản vượt hạn mức | MSG 19 | Đạt |
| TC-12 | Xác nhận khi danh sách trống | MSG 20 | Đạt |
| TC-13 | Lập phiếu cho bản vừa bị đặt trực tuyến | MSG 21; không bản nào trong lượt đổi trạng thái | Đạt: bản còn lại vẫn Sẵn sàng, không có phiếu mượn mới |
| TC-14 | Lập phiếu từ phiếu đặt của chính độc giả | MSG 23; bản Đang mượn; phiếu đặt Đã nhận sách | Đạt |
| TC-15 | Trả sách với tình trạng hư hỏng | Phiếu đóng; bản Hư hỏng; có dòng lịch sử | Đạt |
| TC-16 | Đổi quy định, sau đó lập phiếu mới | Phiếu mới dùng phiên bản mới; phiếu cũ giữ phiên bản cũ | Đạt: phiếu mới phiên bản 2, hạn 90 ngày; phiếu cũ giữ phiên bản 1 |

Ca thêm: cơ sở dữ liệu từ chối sửa, xóa lịch sử (Đạt); chỉ mục duy nhất có điều kiện từ chối phiếu đặt thứ hai cho cùng
bản sách (Đạt); đối soát khớp sau giao dịch (Đạt).

## Chức năng bổ sung ngày 16/12 (ManagementFeaturesIT)

| Ca | Kết quả |
|---|---|
| UC-06 Độc giả tự gia hạn: thêm 30 ngày, lần hai bị chặn vì quá số lần tối đa | Đạt |
| UC-06 Không gia hạn phiếu của người khác; không gia hạn khi đầu sách đang có phiếu đặt | Đạt |
| UC-02 Thêm đầu sách, thêm bản sách; trùng mã bị từ chối; bản đang mượn không đổi trạng thái được | Đạt |
| UC-03 Thêm độc giả, trùng mã bị từ chối; khóa thẻ thì đặt mượn nhận MSG 03 | Đạt |
| UC-12 Quản trị tạo tài khoản, khóa tài khoản thì không đăng nhập được | Đạt |
| UC-12 Chỉ Quản trị vào được trang tài khoản và nhật ký kiểm toán | Đạt |

Chạy thử trên trình duyệt (toàn bộ hệ thống qua Nginx): đặt mượn, lập phiếu, trả, gia hạn trực tuyến, thêm đầu sách T14
và bản BS1401, thêm độc giả SV006, tạo tài khoản sv006 rồi đăng nhập được, khóa sv002 thì sv002 không đăng nhập được.
Không có lỗi giao diện; chỉ có các phản hồi 401/409 đúng dự kiến. Ảnh ở `docs/anh-man-hinh/` (01–16).

## Bảng 5.3 – phần đã đo được

| Yêu cầu | Cách làm | Kết quả |
|---|---|---|
| NFR-CONS-01 / QAS-04 | 20 luồng cùng chờ một tín hiệu rồi đặt đầu sách còn 1 bản, lặp 100 lượt, đối soát dữ liệu mỗi lượt | 100/100 lượt đạt (đúng 1 MSG 09, 19 MSG 07, đúng 1 phiếu đặt); 0 lượt cấp trùng; 2.000 yêu cầu, thời gian phản hồi p95 = 32 ms, chậm nhất 85 ms (lần chạy 13/12: p95 23 ms, chậm nhất 54 ms; chênh lệch do máy ảo, không phải do thay đổi mã) |
| Tranh chấp quầy – trực tuyến | Đặt trực tuyến và lập phiếu tại quầy cùng lúc cho cùng một bản, 50 lượt | 50/50 lượt đúng một bên thành công, đối soát khớp. Lưu ý: cả 50 lượt bên quầy đều thắng vì luồng quầy tới bước khóa bản sách sớm hơn; ca này chứng minh không cấp trùng, không chứng minh hai bên có cơ hội ngang nhau |
| NFR-SEC-01 | Gọi API bằng từng vai trò; sai mật khẩu; kiểm tra bảng tài khoản và nhật ký | Truy cập trái quyền trả 401/403; mật khẩu đều dạng băm bcrypt; đăng nhập đúng và sai đều có dòng nhật ký |

Chưa đo: NFR-PERF-01, NFR-PERF-02 (cần 100 phiên trên 50.000 bản), NFR-SCAL-01, NFR-AVAIL-01, NFR-RELI-01,
NFR-USAB-01. Ca đồng thời ở trên chạy trong cùng tiến trình với ứng dụng, không qua HTTP và Nginx, nên chưa phải kiểm thử tải.
