-- V6: Lịch sử nhập dữ liệu từ tệp cũ (UC-11).
CREATE TABLE import_log (
  import_id          BIGSERIAL PRIMARY KEY,
  occurred_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  dataset            VARCHAR(20) NOT NULL CHECK (dataset IN ('TITLES','COPIES','READERS')),
  file_name          VARCHAR(255) NOT NULL,
  total_rows         INT NOT NULL CHECK (total_rows >= 0),
  imported_count     INT NOT NULL CHECK (imported_count >= 0),
  skipped_count      INT NOT NULL CHECK (skipped_count >= 0),
  performed_by       VARCHAR(50) NOT NULL,
  performed_by_name  VARCHAR(100)
);

-- Lịch sử nhập dữ liệu chỉ thêm mới, không sửa, không xóa (CON-DATA-04).
CREATE TRIGGER trg_import_log_append_only BEFORE UPDATE OR DELETE ON import_log
  FOR EACH ROW EXECUTE FUNCTION forbid_change();
