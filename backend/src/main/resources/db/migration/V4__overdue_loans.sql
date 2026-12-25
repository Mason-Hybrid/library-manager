-- Thêm 2 phiếu mượn quá hạn cho dữ liệu mẫu (trang Tổng quan, Lịch sử và đối soát, Trả sách).
-- SV002 (thẻ bị khóa) mượn giáo trình BS0502 80 ngày trước, hạn 60 ngày: quá hạn 20 ngày.
-- SV003 mượn sách tham khảo BS1002 45 ngày trước, hạn 30 ngày: quá hạn 15 ngày (thêm vào phiếu quá hạn có sẵn).
-- Không dùng độc giả hoặc bản sách mà các ca kiểm thử cần ở trạng thái bình thường.
-- Bản sách nào không còn Sẵn sàng (cơ sở dữ liệu đã dùng một thời gian) thì bỏ qua, không tạo phiếu trùng.
WITH src(reader_code, barcode, days_ago) AS (
    VALUES ('SV002', 'BS0502', 80), ('SV003', 'BS1002', 45)
), ins AS (
    INSERT INTO loan_transaction(reader_id, copy_id, policy_id, borrowed_at, due_at, status)
    SELECT r.reader_id, c.copy_id, p.policy_id,
           now() - make_interval(days => s.days_ago),
           now() - make_interval(days => s.days_ago) + make_interval(days => p.loan_days),
           'ON_LOAN'
    FROM src s
    JOIN reader r ON r.reader_code = s.reader_code
    JOIN book_copy c ON c.barcode = s.barcode AND c.status = 'AVAILABLE' AND c.usage_mode = 'BORROWABLE'
    JOIN book_title t ON t.title_id = c.title_id
    JOIN borrowing_policy p ON p.reader_group = r.reader_group AND p.doc_type = t.doc_type AND p.version = 1
    RETURNING loan_id, copy_id, reader_id, borrowed_at
), upd AS (
    UPDATE book_copy SET status = 'BORROWED' WHERE copy_id IN (SELECT copy_id FROM ins)
)
INSERT INTO transaction_history(event_type, copy_id, reader_id, reader_code, barcode, ref_id, occurred_at, performed_by, detail)
SELECT 'LOAN', i.copy_id, i.reader_id, r.reader_code, c.barcode, 'PM' || lpad(i.loan_id::text, 4, '0'), i.borrowed_at, 'thuthu01', 'Dữ liệu mẫu'
FROM ins i
JOIN reader r ON r.reader_id = i.reader_id
JOIN book_copy c ON c.copy_id = i.copy_id;
