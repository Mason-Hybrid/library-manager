const TARGET_LABEL = {
  account: 'Tài khoản',
  user: 'Tài khoản',
  user_account: 'Tài khoản',
  policy: 'Quy định',
  borrowing_policy: 'Quy định',
  title: 'Đầu sách',
  book_title: 'Đầu sách',
  copy: 'Bản sách',
  book_copy: 'Bản sách',
  reader: 'Độc giả',
  location: 'Vị trí',
  shelf_location: 'Vị trí',
  setting: 'Cấu hình',
  system_setting: 'Cấu hình',
  reservation: 'Phiếu đặt',
  loan: 'Phiếu mượn',
  loan_transaction: 'Phiếu mượn',
  import: 'Nhập dữ liệu',
};

const ENUM_VALUE_LABEL = {
  STUDENT_TEXTBOOK: 'Sinh viên - Giáo trình',
  STUDENT_REFERENCE: 'Sinh viên - Tham khảo',
  LECTURER_TEXTBOOK: 'Giảng viên - Giáo trình',
  LECTURER_REFERENCE: 'Giảng viên - Tham khảo',
  block_overdue: 'Chặn khi quá hạn',
  READER: 'Độc giả',
  LIBRARIAN: 'Nhân viên',
  MANAGER: 'Quản lý',
  ADMIN: 'Quản trị',
  ACTIVE: 'Hoạt động',
  LOCKED: 'Bị khóa',
  EXPIRED: 'Hết hạn',
  AVAILABLE: 'Sẵn sàng',
  RESERVED: 'Đang giữ chỗ',
  BORROWED: 'Đang mượn',
  DAMAGED: 'Hư hỏng',
  LOST: 'Mất',
  TITLES: 'Đầu sách',
  COPIES: 'Bản sách',
  READERS: 'Độc giả',
  true: 'Bật',
  false: 'Tắt',
};

export function fmtEnumValue(v) {
  if (v === null || v === undefined) return '';
  const key = String(v).trim();
  return ENUM_VALUE_LABEL[key] || key;
}

const pad = (n) => String(n).padStart(2, '0');

export function parseViOrIsoDate(v) {
  if (!v) return null;
  const s = String(v).trim();
  const viFull = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (viFull) {
    return new Date(+viFull[3], +viFull[2] - 1, +viFull[1], 23, 59, 59, 999);
  }
  const isoOnly = s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (isoOnly) {
    return new Date(+isoOnly[1], +isoOnly[2] - 1, +isoOnly[3], 23, 59, 59, 999);
  }
  const d = new Date(s);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function parseViOrIsoDateTime(v) {
  if (!v) return null;
  const s = String(v).trim();
  const vi1 = s.match(/^(\d{1,2}):(\d{2})\s+(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (vi1) {
    return new Date(+vi1[5], +vi1[4] - 1, +vi1[3], +vi1[1], +vi1[2], 0, 0);
  }
  const vi2 = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})[,\s]+(\d{1,2}):(\d{2})/);
  if (vi2) {
    return new Date(+vi2[3], +vi2[2] - 1, +vi2[1], +vi2[4], +vi2[5], 0, 0);
  }
  const d = new Date(s);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function fmtDate(v) {
  if (!v) return '-';
  const s = String(v).trim();
  const vi = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (vi) {
    return `${pad(+vi[1])}/${pad(+vi[2])}/${vi[3]}`;
  }
  const iso = s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (iso) {
    return `${iso[3]}/${iso[2]}/${iso[1]}`;
  }
  const d = new Date(s);
  if (Number.isNaN(d.getTime())) return s;
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
}

export function fmtDateTime(v) {
  if (!v) return '-';
  const d = parseViOrIsoDateTime(v);
  if (!d) return String(v);
  return `${pad(d.getHours())}:${pad(d.getMinutes())} ${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
}

export function relativeDueLabel(v) {
  const d = parseViOrIsoDate(v);
  if (!d) return '';
  const now = new Date();
  const todayEnd = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);
  const diffDays = Math.round((d.getTime() - todayEnd.getTime()) / 86400000);
  if (diffDays < 0) return `Quá hạn ${Math.abs(diffDays)} ngày`;
  if (diffDays === 0) return 'Hạn hôm nay';
  return `Còn ${diffDays} ngày`;
}

export function relativeHoldLabel(v) {
  const d = parseViOrIsoDateTime(v);
  if (!d) return '';
  const diffMs = d.getTime() - Date.now();
  if (diffMs <= 0) return 'Đã quá hạn nhận';
  const hours = Math.floor(diffMs / 3600000);
  if (hours < 1) return 'Còn dưới 1 giờ';
  if (hours >= 48) return `Còn ${Math.floor(hours / 24)} ngày`;
  return `Còn ${hours} giờ`;
}

export function fmtAuditTarget(targetType, targetId) {
  const key = String(targetType || '').trim().toLowerCase();
  const label = TARGET_LABEL[key] || targetType || '-';
  if (targetId === null || targetId === undefined || String(targetId).trim() === '') return label;
  const raw = String(targetId).trim();
  const translated = ENUM_VALUE_LABEL[raw] || raw;
  return `${label}: ${translated}`;
}

export function todayIso() {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function formatLocationShort(loc) {
  if (!loc) return '';
  let s = String(loc).trim();
  s = s.replace(/^thư viện trung tâm\s*[-·,]\s*/i, '');
  s = s.replace(/\s*[-·]\s*(giá\s+)/i, ', $1');
  return s;
}

export function formatLocations(locations = []) {
  if (!Array.isArray(locations)) return '';
  const seen = new Set();
  const out = [];
  for (const loc of locations) {
    const short = formatLocationShort(loc);
    if (short && !seen.has(short)) {
      seen.add(short);
      out.push(short);
    }
  }
  return out.join('; ');
}
