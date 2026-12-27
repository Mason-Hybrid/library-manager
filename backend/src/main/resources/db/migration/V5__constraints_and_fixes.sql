-- V5: Bổ sung ràng buộc nhất quán và sửa lệch lược đồ so với đặc tả báo cáo.

-- Mục 3.4.2: mỗi độc giả chỉ gắn với tối đa một tài khoản.
CREATE UNIQUE INDEX IF NOT EXISTS ux_user_account_reader
  ON user_account(reader_id)
  WHERE reader_id IS NOT NULL;

-- Ràng buộc giá trị hợp lệ cho bảng quy định mượn trả.
ALTER TABLE borrowing_policy
  ADD CONSTRAINT chk_policy_reader_group CHECK (reader_group IN ('STUDENT','LECTURER'));
ALTER TABLE borrowing_policy
  ADD CONSTRAINT chk_policy_doc_type CHECK (doc_type IN ('TEXTBOOK','REFERENCE'));

-- Mở rộng chỉ mục duy nhất có điều kiện trên loan_transaction để bao phủ cả OVERDUE (Bảng 3.13).
DROP INDEX IF EXISTS ux_loan_active_copy;
CREATE UNIQUE INDEX ux_loan_active_copy
  ON loan_transaction(copy_id)
  WHERE status IN ('ON_LOAN','OVERDUE');
