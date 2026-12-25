-- Dữ liệu mẫu cho demo. Quy định mẫu lấy theo Bảng 1.5; thời hạn giữ sách mặc định 24 giờ (Bảng 2.17).
-- Mật khẩu mọi tài khoản mẫu: matkhau123

INSERT INTO role(role_id, role_name) VALUES (1,'READER'),(2,'LIBRARIAN'),(3,'MANAGER'),(4,'ADMIN');

INSERT INTO system_setting VALUES ('block_overdue','true');

INSERT INTO shelf_location VALUES
 ('L1','Thư viện trung tâm','Phòng mượn giáo trình, tầng 2','GT-A01','Quầy mượn trả tầng 2'),
 ('L2','Thư viện trung tâm','Phòng mượn giáo trình, tầng 2','GT-A02','Quầy mượn trả tầng 2'),
 ('L3','Thư viện trung tâm','Phòng mượn tham khảo, tầng 3','TK-B01','Quầy mượn trả tầng 3'),
 ('L4','Thư viện trung tâm','Phòng đọc tại chỗ, tầng 1','DT-C01','Quầy phòng đọc tầng 1');

INSERT INTO book_title VALUES
 ('T01','978-604-1001','Kiến trúc và thiết kế phần mềm','Nguyễn Văn Hùng, Trần Thu Hà','NXB mẫu',2019,'TEXTBOOK',TRUE),
 ('T02','978-604-1038','Cơ sở dữ liệu','Phạm Minh Tuấn','NXB mẫu',2020,'TEXTBOOK',TRUE),
 ('T03','978-604-1075','Lập trình hướng đối tượng với Java','Lê Quang Vinh','NXB mẫu',2021,'TEXTBOOK',TRUE),
 ('T04','978-604-1112','Mạng máy tính','Đặng Thị Lan','NXB mẫu',2022,'TEXTBOOK',TRUE),
 ('T05','978-604-1149','Phân tích và thiết kế hệ thống thông tin','Vũ Đức Thắng','NXB mẫu',2023,'TEXTBOOK',TRUE),
 ('T06','978-604-1186','Hệ điều hành','Ngô Thanh Bình','NXB mẫu',2024,'TEXTBOOK',TRUE),
 ('T07','978-604-1223','Từ điển thuật ngữ công nghệ thông tin','Nhiều tác giả','NXB mẫu',2019,'REFERENCE',TRUE),
 ('T08','978-604-1260','Kiểm thử phần mềm','Trịnh Văn Long','NXB mẫu',2020,'REFERENCE',TRUE),
 ('T09','978-604-1297','Quản trị dự án phần mềm','Bùi Thị Hạnh','NXB mẫu',2021,'REFERENCE',TRUE),
 ('T10','978-604-1334','Điện toán đám mây','Hoàng Văn Nam','NXB mẫu',2022,'REFERENCE',TRUE),
 ('T11','978-604-1371','An toàn thông tin','Đỗ Minh Khôi','NXB mẫu',2023,'REFERENCE',TRUE),
 ('T12','978-604-1408','Trí tuệ nhân tạo cơ bản','Lý Thu Trang','NXB mẫu',2024,'REFERENCE',TRUE),
 ('T13','978-604-1445','Thiết kế giao diện người dùng','Mai Anh Tú','NXB mẫu',2019,'REFERENCE',TRUE);

-- Mã bản sách: BS + số đầu sách (2 chữ số) + số thứ tự bản (2 chữ số)
INSERT INTO book_copy(title_id, location_id, barcode, status, usage_mode) VALUES
 ('T01','L1','BS0101','AVAILABLE','BORROWABLE'), ('T01','L4','BS0102','AVAILABLE','READ_ONLY'),
 ('T02','L1','BS0201','AVAILABLE','BORROWABLE'), ('T02','L1','BS0202','AVAILABLE','BORROWABLE'),
 ('T02','L1','BS0203','AVAILABLE','BORROWABLE'), ('T02','L1','BS0204','AVAILABLE','BORROWABLE'),
 ('T03','L1','BS0301','AVAILABLE','BORROWABLE'), ('T03','L1','BS0302','AVAILABLE','BORROWABLE'), ('T03','L1','BS0303','AVAILABLE','BORROWABLE'),
 ('T04','L2','BS0401','AVAILABLE','BORROWABLE'), ('T04','L2','BS0402','AVAILABLE','BORROWABLE'),
 ('T05','L2','BS0501','AVAILABLE','BORROWABLE'), ('T05','L2','BS0502','AVAILABLE','BORROWABLE'), ('T05','L2','BS0503','DAMAGED','BORROWABLE'),
 ('T06','L2','BS0601','AVAILABLE','BORROWABLE'), ('T06','L2','BS0602','AVAILABLE','BORROWABLE'),
 ('T07','L4','BS0701','AVAILABLE','READ_ONLY'),  ('T07','L4','BS0702','AVAILABLE','READ_ONLY'),
 ('T08','L3','BS0801','AVAILABLE','BORROWABLE'), ('T08','L3','BS0802','AVAILABLE','BORROWABLE'),
 ('T09','L3','BS0901','AVAILABLE','BORROWABLE'), ('T09','L3','BS0902','AVAILABLE','BORROWABLE'),
 ('T10','L3','BS1001','AVAILABLE','BORROWABLE'), ('T10','L3','BS1002','AVAILABLE','BORROWABLE'),
 ('T11','L3','BS1101','AVAILABLE','BORROWABLE'), ('T11','L3','BS1102','AVAILABLE','BORROWABLE'),
 ('T12','L3','BS1201','AVAILABLE','BORROWABLE'), ('T12','L3','BS1202','AVAILABLE','BORROWABLE'),
 ('T13','L3','BS1301','AVAILABLE','BORROWABLE'), ('T13','L3','BS1302','AVAILABLE','BORROWABLE');

INSERT INTO reader(reader_code, full_name, email, reader_group, card_status, card_expiry) VALUES
 ('SV001','Nguyễn Văn An',  'sv001@example.edu.vn','STUDENT','ACTIVE', CURRENT_DATE + 365),
 ('SV002','Trần Thị Bình',  'sv002@example.edu.vn','STUDENT','LOCKED', CURRENT_DATE + 365),
 ('SV003','Lê Minh Châu',   'sv003@example.edu.vn','STUDENT','ACTIVE', CURRENT_DATE + 365),
 ('SV004','Phạm Quốc Dũng', 'sv004@example.edu.vn','STUDENT','ACTIVE', CURRENT_DATE + 365),
 ('SV005','Hoàng Thu Hà',   'sv005@example.edu.vn','STUDENT','ACTIVE', CURRENT_DATE + 365),
 ('GV001','Đỗ Thanh Hải',   'gv001@example.edu.vn','LECTURER','ACTIVE',CURRENT_DATE + 365);

INSERT INTO borrowing_policy(reader_group, doc_type, max_items, loan_days, max_renewals, hold_hours, version, effective_from) VALUES
 ('STUDENT', 'TEXTBOOK', 10,60,1,24,1, date_trunc('day', now()) - interval '120 days'),
 ('STUDENT', 'REFERENCE', 5,30,1,24,1, date_trunc('day', now()) - interval '120 days'),
 ('LECTURER','TEXTBOOK', 15,60,1,24,1, date_trunc('day', now()) - interval '120 days'),
 ('LECTURER','REFERENCE', 5,30,1,24,1, date_trunc('day', now()) - interval '120 days');

INSERT INTO user_account(username, password_hash, role_id, reader_id, display_name)
SELECT lower(r.reader_code), crypt('matkhau123', gen_salt('bf', 10)), 1, r.reader_id, r.full_name FROM reader r;
INSERT INTO user_account(username, password_hash, role_id, reader_id, display_name) VALUES
 ('thuthu01', crypt('matkhau123', gen_salt('bf', 10)), 2, NULL, 'Nhân viên quầy'),
 ('quanly01', crypt('matkhau123', gen_salt('bf', 10)), 3, NULL, 'Quản lý thư viện'),
 ('quantri01',crypt('matkhau123', gen_salt('bf', 10)), 4, NULL, 'Quản trị hệ thống');

-- Giao dịch có sẵn: SV003 quá hạn; Mạng máy tính hết bản; SV004 đủ 5 sách tham khảo; SV001 đang giữ 1 phiếu đặt
CREATE TEMP TABLE seed_loan(reader_code text, barcode text, days_ago int);
INSERT INTO seed_loan VALUES
 ('SV003','BS0301',70), ('GV001','BS0401',5), ('SV004','BS0402',3),
 ('SV004','BS0801',4), ('SV004','BS0901',4), ('SV004','BS1001',4), ('SV004','BS1101',4), ('SV004','BS1201',4);

INSERT INTO loan_transaction(reader_id, copy_id, policy_id, borrowed_at, due_at, status)
SELECT r.reader_id, c.copy_id, p.policy_id,
       now() - make_interval(days => s.days_ago),
       now() - make_interval(days => s.days_ago) + make_interval(days => p.loan_days),
       'ON_LOAN'
FROM seed_loan s
JOIN reader r ON r.reader_code = s.reader_code
JOIN book_copy c ON c.barcode = s.barcode
JOIN book_title t ON t.title_id = c.title_id
JOIN borrowing_policy p ON p.reader_group = r.reader_group AND p.doc_type = t.doc_type AND p.version = 1;

UPDATE book_copy SET status = 'BORROWED' WHERE barcode IN (SELECT barcode FROM seed_loan);

INSERT INTO transaction_history(event_type, copy_id, reader_id, reader_code, barcode, ref_id, occurred_at, performed_by, detail)
SELECT 'LOAN', l.copy_id, l.reader_id, r.reader_code, c.barcode, 'PM' || lpad(l.loan_id::text, 4, '0'), l.borrowed_at, 'thuthu01', 'Dữ liệu mẫu'
FROM loan_transaction l JOIN reader r USING (reader_id) JOIN book_copy c USING (copy_id) ORDER BY l.loan_id;

INSERT INTO reservation(reader_id, copy_id, reserved_at, expires_at, status)
SELECT r.reader_id, c.copy_id, now() - interval '4 hours', now() + interval '20 hours', 'RESERVED'
FROM reader r, book_copy c WHERE r.reader_code = 'SV001' AND c.barcode = 'BS0201';
UPDATE book_copy SET status = 'RESERVED' WHERE barcode = 'BS0201';
INSERT INTO transaction_history(event_type, copy_id, reader_id, reader_code, barcode, ref_id, occurred_at, performed_by, detail)
SELECT 'RESERVE', x.copy_id, x.reader_id, r.reader_code, c.barcode, 'PD' || lpad(x.reservation_id::text, 4, '0'), x.reserved_at, 'sv001', 'Dữ liệu mẫu'
FROM reservation x JOIN reader r USING (reader_id) JOIN book_copy c USING (copy_id);

DROP TABLE seed_loan;
