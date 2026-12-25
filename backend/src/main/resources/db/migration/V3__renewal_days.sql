-- UC-06: số ngày cộng thêm mỗi lần gia hạn là tham số cấu hình (mục 1.5).
-- Giá trị mẫu theo Bảng 1.5 [2]: giáo trình 30 ngày, tham khảo 07 ngày.
ALTER TABLE borrowing_policy ADD COLUMN renew_days INT NOT NULL DEFAULT 30 CHECK (renew_days > 0);
UPDATE borrowing_policy SET renew_days = 7 WHERE doc_type = 'REFERENCE';
