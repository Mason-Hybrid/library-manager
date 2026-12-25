-- Lược đồ theo Bảng 3.25 (mục 3.5.2). Tên bảng, cột lấy theo sơ đồ lớp, viết thường nối gạch dưới.
CREATE EXTENSION IF NOT EXISTS unaccent;
CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- unaccent() không đánh dấu IMMUTABLE nên bọc lại để dùng được trong chỉ mục (CON-TECH-04)
CREATE OR REPLACE FUNCTION f_unaccent(text) RETURNS text
  LANGUAGE sql IMMUTABLE PARALLEL SAFE STRICT
  AS $$ SELECT public.unaccent('public.unaccent'::regdictionary, $1) $$;

CREATE TABLE book_title (
  title_id      VARCHAR(20) PRIMARY KEY,
  isbn          VARCHAR(20),
  title         VARCHAR(300) NOT NULL,
  authors       VARCHAR(300) NOT NULL,
  publisher     VARCHAR(200),
  publish_year  INT,
  doc_type      VARCHAR(10)  NOT NULL CHECK (doc_type IN ('TEXTBOOK','REFERENCE')),
  active        BOOLEAN NOT NULL DEFAULT TRUE
);
CREATE INDEX idx_book_title_search ON book_title
  USING gin (f_unaccent(lower(title || ' ' || authors || ' ' || coalesce(isbn,'') || ' ' || title_id)) gin_trgm_ops);

CREATE TABLE shelf_location (
  location_id     VARCHAR(10) PRIMARY KEY,
  branch          VARCHAR(100) NOT NULL,
  room            VARCHAR(100) NOT NULL,
  shelf_code      VARCHAR(20)  NOT NULL,
  pickup_counter  VARCHAR(100) NOT NULL
);

CREATE TABLE book_copy (
  copy_id      BIGSERIAL PRIMARY KEY,
  title_id     VARCHAR(20) NOT NULL REFERENCES book_title(title_id),
  location_id  VARCHAR(10) NOT NULL REFERENCES shelf_location(location_id),
  barcode      VARCHAR(30) NOT NULL UNIQUE,
  status       VARCHAR(12) NOT NULL CHECK (status IN ('AVAILABLE','RESERVED','BORROWED','DAMAGED','LOST')),
  usage_mode   VARCHAR(12) NOT NULL CHECK (usage_mode IN ('BORROWABLE','READ_ONLY')),
  acquired_at  DATE NOT NULL DEFAULT CURRENT_DATE
);
CREATE INDEX idx_book_copy_title_status ON book_copy(title_id, status, usage_mode);

CREATE TABLE reader (
  reader_id     BIGSERIAL PRIMARY KEY,
  reader_code   VARCHAR(20) NOT NULL UNIQUE,
  full_name     VARCHAR(100) NOT NULL,
  email         VARCHAR(100),
  reader_group  VARCHAR(10) NOT NULL CHECK (reader_group IN ('STUDENT','LECTURER')),
  card_status   VARCHAR(10) NOT NULL CHECK (card_status IN ('ACTIVE','LOCKED','EXPIRED')),
  card_expiry   DATE NOT NULL
);

CREATE TABLE borrowing_policy (
  policy_id       BIGSERIAL PRIMARY KEY,
  reader_group    VARCHAR(10) NOT NULL,
  doc_type        VARCHAR(10) NOT NULL,
  max_items       INT NOT NULL CHECK (max_items > 0),
  loan_days       INT NOT NULL CHECK (loan_days > 0),
  max_renewals    INT NOT NULL CHECK (max_renewals >= 0),
  hold_hours      INT NOT NULL CHECK (hold_hours > 0),
  version         INT NOT NULL,
  effective_from  TIMESTAMPTZ NOT NULL,
  UNIQUE (reader_group, doc_type, version)
);

-- Tham số bật/tắt của quy định (chặn khi còn sách quá hạn: MSG 05, MSG 14)
CREATE TABLE system_setting (
  setting_key    VARCHAR(50) PRIMARY KEY,
  setting_value  VARCHAR(100) NOT NULL
);

CREATE TABLE reservation (
  reservation_id  BIGSERIAL PRIMARY KEY,
  reader_id       BIGINT NOT NULL REFERENCES reader(reader_id),
  copy_id         BIGINT NOT NULL REFERENCES book_copy(copy_id),
  reserved_at     TIMESTAMPTZ NOT NULL,
  expires_at      TIMESTAMPTZ NOT NULL,
  status          VARCHAR(10) NOT NULL CHECK (status IN ('RESERVED','FULFILLED','CANCELLED','EXPIRED'))
);
-- Lớp bảo vệ cuối của NFR-CONS-01: một bản sách tối đa 1 phiếu đặt đang giữ chỗ
CREATE UNIQUE INDEX ux_reservation_active_copy ON reservation(copy_id) WHERE status = 'RESERVED';
CREATE INDEX idx_reservation_reader ON reservation(reader_id, status);
CREATE INDEX idx_reservation_expiry ON reservation(expires_at) WHERE status = 'RESERVED';

CREATE TABLE loan_transaction (
  loan_id         BIGSERIAL PRIMARY KEY,
  reader_id       BIGINT NOT NULL REFERENCES reader(reader_id),
  copy_id         BIGINT NOT NULL REFERENCES book_copy(copy_id),
  policy_id       BIGINT NOT NULL REFERENCES borrowing_policy(policy_id),
  reservation_id  BIGINT REFERENCES reservation(reservation_id),
  borrowed_at     TIMESTAMPTZ NOT NULL,
  due_at          TIMESTAMPTZ NOT NULL,
  returned_at     TIMESTAMPTZ,
  renew_count     INT NOT NULL DEFAULT 0,
  status          VARCHAR(10) NOT NULL CHECK (status IN ('ON_LOAN','RETURNED','OVERDUE'))
);
-- Một bản sách tối đa 1 phiếu mượn đang mượn
CREATE UNIQUE INDEX ux_loan_active_copy ON loan_transaction(copy_id) WHERE status = 'ON_LOAN';
CREATE INDEX idx_loan_reader ON loan_transaction(reader_id, status);

CREATE TABLE transaction_history (
  event_id      BIGSERIAL PRIMARY KEY,
  event_type    VARCHAR(20) NOT NULL,
  copy_id       BIGINT,
  reader_id     BIGINT,
  reader_code   VARCHAR(20),   -- ảnh chụp mã độc giả, mã bản sách lúc ghi để tra cứu
  barcode       VARCHAR(30),   -- mà không đọc bảng của mô-đun khác
  ref_id        VARCHAR(30),
  occurred_at   TIMESTAMPTZ NOT NULL,
  performed_by  VARCHAR(50),
  detail        VARCHAR(300)
);

CREATE TABLE role (
  role_id    INT PRIMARY KEY,
  role_name  VARCHAR(20) NOT NULL UNIQUE
);

CREATE TABLE user_account (
  account_id     BIGSERIAL PRIMARY KEY,
  username       VARCHAR(50) NOT NULL UNIQUE,
  password_hash  VARCHAR(100) NOT NULL,
  role_id        INT NOT NULL REFERENCES role(role_id),
  reader_id      BIGINT REFERENCES reader(reader_id),
  display_name   VARCHAR(100),
  active         BOOLEAN NOT NULL DEFAULT TRUE,
  last_login_at  TIMESTAMPTZ
);

CREATE TABLE audit_log (
  audit_id     BIGSERIAL PRIMARY KEY,
  account_id   BIGINT,
  action       VARCHAR(50) NOT NULL,
  target_type  VARCHAR(50),
  target_id    VARCHAR(50),
  occurred_at  TIMESTAMPTZ NOT NULL,
  ip_address   VARCHAR(50)
);

-- Lịch sử và nhật ký chỉ thêm, không sửa, không xóa (CON-DATA-04)
CREATE OR REPLACE FUNCTION forbid_change() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'Bảng % chỉ cho phép thêm mới', TG_TABLE_NAME;
END $$;
CREATE TRIGGER trg_history_append_only BEFORE UPDATE OR DELETE ON transaction_history
  FOR EACH ROW EXECUTE FUNCTION forbid_change();
CREATE TRIGGER trg_audit_append_only BEFORE UPDATE OR DELETE ON audit_log
  FOR EACH ROW EXECUTE FUNCTION forbid_change();
