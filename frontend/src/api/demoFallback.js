const STORE_KEY = 'thuvien.demo.state.v2';
const SESSION_IDLE_MS = 30 * 60 * 1000;

function sessionAccountId(entry) {
  if (entry == null) return null;
  if (typeof entry === 'object') return entry.accountId ?? null;
  return entry;
}

const norm = (s = '') => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[đĐ]/g, 'd').toLowerCase().trim();
const fmtDate = (d) => new Date(d).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });
const fmtDateTime = (d) => new Date(d).toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit', year: 'numeric' });
const isoDate = (offsetDays = 0) => {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const daysFromNow = (days) => new Date(Date.now() + days * 86400000).toISOString();
const hoursFromNow = (hours) => new Date(Date.now() + hours * 3600000).toISOString();

const ROLE_LABEL = { READER: 'Độc giả', LIBRARIAN: 'Nhân viên', MANAGER: 'Quản lý', ADMIN: 'Quản trị' };
const DOC_LABEL = { TEXTBOOK: 'Giáo trình', REFERENCE: 'Tham khảo' };
const GROUP_LABEL = { STUDENT: 'Sinh viên', LECTURER: 'Giảng viên' };
const RES_LABEL = { RESERVED: 'Đang giữ chỗ', FULFILLED: 'Đã nhận sách', CANCELLED: 'Đã hủy', EXPIRED: 'Hết hạn' };
const LOAN_LABEL = { ON_LOAN: 'Đang mượn', RETURNED: 'Đã trả', OVERDUE: 'Quá hạn' };
const COPY_STATUS_LABEL = { AVAILABLE: 'Sẵn sàng', RESERVED: 'Đang giữ chỗ', BORROWED: 'Đang mượn', DAMAGED: 'Hư hỏng', LOST: 'Mất' };

function createSeedState() {
  const locations = [
    { locationId: 'L1', branch: 'Thư viện trung tâm', room: 'Phòng mượn giáo trình, tầng 2', shelfCode: 'GT-A01', pickupCounter: 'Quầy mượn trả tầng 2' },
    { locationId: 'L2', branch: 'Thư viện trung tâm', room: 'Phòng mượn giáo trình, tầng 2', shelfCode: 'GT-A02', pickupCounter: 'Quầy mượn trả tầng 2' },
    { locationId: 'L3', branch: 'Thư viện trung tâm', room: 'Phòng mượn tham khảo, tầng 3', shelfCode: 'TK-B01', pickupCounter: 'Quầy mượn trả tầng 3' },
    { locationId: 'L4', branch: 'Thư viện trung tâm', room: 'Phòng đọc tại chỗ, tầng 1', shelfCode: 'DT-C01', pickupCounter: 'Quầy phòng đọc tầng 1' },
  ];

  const titles = [
    { titleId: 'T01', isbn: '978-604-1001', title: 'Kiến trúc và thiết kế phần mềm', authors: 'Nguyễn Văn Hùng, Trần Thu Hà', publisher: 'NXB Đại học', publishYear: 2019, docType: 'TEXTBOOK', active: true },
    { titleId: 'T02', isbn: '978-604-1038', title: 'Cơ sở dữ liệu', authors: 'Phạm Minh Tuấn', publisher: 'NXB Đại học', publishYear: 2020, docType: 'TEXTBOOK', active: true },
    { titleId: 'T03', isbn: '978-604-1075', title: 'Lập trình hướng đối tượng với Java', authors: 'Lê Quang Vinh', publisher: 'NXB Đại học', publishYear: 2021, docType: 'TEXTBOOK', active: true },
    { titleId: 'T04', isbn: '978-604-1112', title: 'Mạng máy tính', authors: 'Đặng Thị Lan', publisher: 'NXB Đại học', publishYear: 2022, docType: 'TEXTBOOK', active: true },
    { titleId: 'T05', isbn: '978-604-1149', title: 'Phân tích và thiết kế hệ thống thông tin', authors: 'Vũ Đức Thắng', publisher: 'NXB Đại học', publishYear: 2023, docType: 'TEXTBOOK', active: true },
    { titleId: 'T06', isbn: '978-604-1186', title: 'Hệ điều hành', authors: 'Ngô Thanh Bình', publisher: 'NXB Đại học', publishYear: 2024, docType: 'TEXTBOOK', active: true },
    { titleId: 'T07', isbn: '978-604-1223', title: 'Từ điển thuật ngữ công nghệ thông tin', authors: 'Nhiều tác giả', publisher: 'NXB Đại học', publishYear: 2019, docType: 'REFERENCE', active: true },
    { titleId: 'T08', isbn: '978-604-1260', title: 'Kiểm thử phần mềm', authors: 'Trịnh Văn Long', publisher: 'NXB Đại học', publishYear: 2020, docType: 'REFERENCE', active: true },
    { titleId: 'T09', isbn: '978-604-1297', title: 'Quản trị dự án phần mềm', authors: 'Bùi Thị Hạnh', publisher: 'NXB Đại học', publishYear: 2021, docType: 'REFERENCE', active: true },
    { titleId: 'T10', isbn: '978-604-1334', title: 'Điện toán đám mây', authors: 'Hoàng Văn Nam', publisher: 'NXB Đại học', publishYear: 2022, docType: 'REFERENCE', active: true },
    { titleId: 'T11', isbn: '978-604-1371', title: 'An toàn thông tin', authors: 'Đỗ Minh Khôi', publisher: 'NXB Đại học', publishYear: 2023, docType: 'REFERENCE', active: true },
    { titleId: 'T12', isbn: '978-604-1408', title: 'Trí tuệ nhân tạo cơ bản', authors: 'Lý Thu Trang', publisher: 'NXB Đại học', publishYear: 2024, docType: 'REFERENCE', active: true },
    { titleId: 'T13', isbn: '978-604-1445', title: 'Thiết kế giao diện người dùng', authors: 'Mai Anh Tú', publisher: 'NXB Đại học', publishYear: 2019, docType: 'REFERENCE', active: true },
  ];

  const copySpecs = [
    ['T01', 'L1', 'BS0101', 'AVAILABLE', 'BORROWABLE'], ['T01', 'L4', 'BS0102', 'AVAILABLE', 'READ_ONLY'],
    ['T02', 'L1', 'BS0201', 'RESERVED', 'BORROWABLE'], ['T02', 'L1', 'BS0202', 'AVAILABLE', 'BORROWABLE'],
    ['T02', 'L1', 'BS0203', 'AVAILABLE', 'BORROWABLE'], ['T02', 'L1', 'BS0204', 'AVAILABLE', 'BORROWABLE'],
    ['T03', 'L1', 'BS0301', 'BORROWED', 'BORROWABLE'], ['T03', 'L1', 'BS0302', 'AVAILABLE', 'BORROWABLE'], ['T03', 'L1', 'BS0303', 'AVAILABLE', 'BORROWABLE'],
    ['T04', 'L2', 'BS0401', 'BORROWED', 'BORROWABLE'], ['T04', 'L2', 'BS0402', 'BORROWED', 'BORROWABLE'],
    ['T05', 'L2', 'BS0501', 'AVAILABLE', 'BORROWABLE'], ['T05', 'L2', 'BS0502', 'BORROWED', 'BORROWABLE'], ['T05', 'L2', 'BS0503', 'DAMAGED', 'BORROWABLE'],
    ['T06', 'L2', 'BS0601', 'AVAILABLE', 'BORROWABLE'], ['T06', 'L2', 'BS0602', 'AVAILABLE', 'BORROWABLE'],
    ['T07', 'L4', 'BS0701', 'AVAILABLE', 'READ_ONLY'], ['T07', 'L4', 'BS0702', 'AVAILABLE', 'READ_ONLY'],
    ['T08', 'L3', 'BS0801', 'BORROWED', 'BORROWABLE'], ['T08', 'L3', 'BS0802', 'AVAILABLE', 'BORROWABLE'],
    ['T09', 'L3', 'BS0901', 'BORROWED', 'BORROWABLE'], ['T09', 'L3', 'BS0902', 'AVAILABLE', 'BORROWABLE'],
    ['T10', 'L3', 'BS1001', 'BORROWED', 'BORROWABLE'], ['T10', 'L3', 'BS1002', 'BORROWED', 'BORROWABLE'],
    ['T11', 'L3', 'BS1101', 'BORROWED', 'BORROWABLE'], ['T11', 'L3', 'BS1102', 'AVAILABLE', 'BORROWABLE'],
    ['T12', 'L3', 'BS1201', 'BORROWED', 'BORROWABLE'], ['T12', 'L3', 'BS1202', 'AVAILABLE', 'BORROWABLE'],
    ['T13', 'L3', 'BS1301', 'AVAILABLE', 'BORROWABLE'], ['T13', 'L3', 'BS1302', 'AVAILABLE', 'BORROWABLE'],
  ];
  const copies = copySpecs.map(([titleId, locationId, barcode, status, usageMode], idx) => ({
    copyId: idx + 1, titleId, locationId, barcode, status, usageMode,
  }));

  const readers = [
    { readerId: 1, readerCode: 'SV001', fullName: 'Nguyễn Văn An', email: 'sv001@example.edu.vn', readerGroup: 'STUDENT', cardStatus: 'ACTIVE', cardExpiry: isoDate(365) },
    { readerId: 2, readerCode: 'SV002', fullName: 'Trần Thị Bình', email: 'sv002@example.edu.vn', readerGroup: 'STUDENT', cardStatus: 'LOCKED', cardExpiry: isoDate(365) },
    { readerId: 3, readerCode: 'SV003', fullName: 'Lê Minh Châu', email: 'sv003@example.edu.vn', readerGroup: 'STUDENT', cardStatus: 'ACTIVE', cardExpiry: isoDate(365) },
    { readerId: 4, readerCode: 'SV004', fullName: 'Phạm Quốc Dũng', email: 'sv004@example.edu.vn', readerGroup: 'STUDENT', cardStatus: 'ACTIVE', cardExpiry: isoDate(365) },
    { readerId: 5, readerCode: 'SV005', fullName: 'Hoàng Thu Hà', email: 'sv005@example.edu.vn', readerGroup: 'STUDENT', cardStatus: 'ACTIVE', cardExpiry: isoDate(365) },
    { readerId: 6, readerCode: 'GV001', fullName: 'Đỗ Thanh Hải', email: 'gv001@example.edu.vn', readerGroup: 'LECTURER', cardStatus: 'ACTIVE', cardExpiry: isoDate(365) },
  ];

  const policies = [
    { policyId: 1, readerGroup: 'STUDENT', docType: 'TEXTBOOK', maxItems: 10, loanDays: 60, maxRenewals: 1, renewDays: 30, holdHours: 24, version: 1, effectiveFrom: daysFromNow(-120) },
    { policyId: 2, readerGroup: 'STUDENT', docType: 'REFERENCE', maxItems: 5, loanDays: 30, maxRenewals: 1, renewDays: 7, holdHours: 24, version: 1, effectiveFrom: daysFromNow(-120) },
    { policyId: 3, readerGroup: 'LECTURER', docType: 'TEXTBOOK', maxItems: 15, loanDays: 60, maxRenewals: 1, renewDays: 30, holdHours: 24, version: 1, effectiveFrom: daysFromNow(-120) },
    { policyId: 4, readerGroup: 'LECTURER', docType: 'REFERENCE', maxItems: 5, loanDays: 30, maxRenewals: 1, renewDays: 7, holdHours: 24, version: 1, effectiveFrom: daysFromNow(-120) },
  ];

  const accounts = [
    ...readers.map((r, i) => ({
      accountId: i + 1, username: r.readerCode.toLowerCase(), role: 'READER', readerId: r.readerId, displayName: r.fullName, active: true,
    })),
    { accountId: 7, username: 'thuthu01', role: 'LIBRARIAN', readerId: null, displayName: 'Nhân viên quầy', active: true },
    { accountId: 8, username: 'quanly01', role: 'MANAGER', readerId: null, displayName: 'Quản lý thư viện', active: true },
    { accountId: 9, username: 'quantri01', role: 'ADMIN', readerId: null, displayName: 'Quản trị hệ thống', active: true },
  ];

  const findCopy = (bc) => copies.find((c) => c.barcode === bc);
  const findReader = (rc) => readers.find((r) => r.readerCode === rc);
  const seedLoans = [
    ['SV003', 'BS0301', 70, 60],
    ['GV001', 'BS0401', 5, 60],
    ['SV004', 'BS0402', 3, 60],
    ['SV004', 'BS0801', 4, 30],
    ['SV004', 'BS0901', 4, 30],
    ['SV004', 'BS1001', 4, 30],
    ['SV004', 'BS1101', 4, 30],
    ['SV004', 'BS1201', 4, 30],
    ['SV002', 'BS0502', 80, 60],
    ['SV003', 'BS1002', 45, 30],
  ];
  const loans = seedLoans.map(([rc, bc, daysAgo, loanDays], idx) => {
    const r = findReader(rc);
    const c = findCopy(bc);
    const t = titles.find((x) => x.titleId === c.titleId);
    const pol = policies.find((x) => x.readerGroup === r.readerGroup && x.docType === t.docType);
    const borrowedIso = daysFromNow(-daysAgo);
    const dueIso = daysFromNow(-daysAgo + loanDays);
    const overdue = new Date(dueIso).getTime() < Date.now();
    return {
      loanId: idx + 1,
      code: `PM${String(idx + 1).padStart(4, '0')}`,
      readerId: r.readerId,
      copyId: c.copyId,
      policyId: pol?.policyId || 1,
      borrowedAt: borrowedIso,
      dueAt: dueIso,
      renewCount: 0,
      status: overdue ? 'OVERDUE' : 'ON_LOAN',
    };
  });

  const reservations = [
    {
      reservationId: 1,
      code: 'PD0001',
      readerId: 1,
      copyId: findCopy('BS0201').copyId,
      reservedAt: hoursFromNow(-4),
      expiresAt: hoursFromNow(20),
      status: 'RESERVED',
    },
  ];

  const history = [
    ...loans.map((l, idx) => {
      const r = readers.find((x) => x.readerId === l.readerId);
      const c = copies.find((x) => x.copyId === l.copyId);
      return {
        eventId: idx + 1,
        eventType: 'LOAN',
        copyId: c.copyId,
        readerId: r.readerId,
        readerCode: r.readerCode,
        barcode: c.barcode,
        refId: l.code,
        occurredAt: l.borrowedAt,
        performedBy: 'thuthu01',
        detail: 'Mượn tại quầy',
      };
    }),
    {
      eventId: loans.length + 1,
      eventType: 'RESERVE',
      copyId: findCopy('BS0201').copyId,
      readerId: 1,
      readerCode: 'SV001',
      barcode: 'BS0201',
      refId: 'PD0001',
      occurredAt: hoursFromNow(-4),
      performedBy: 'sv001',
      detail: 'Đặt mượn trực tuyến',
    },
  ].sort((a, b) => new Date(b.occurredAt) - new Date(a.occurredAt));

  const audit = [
    { auditId: 1, occurredAt: hoursFromNow(-1), accountId: 7, action: 'LOGIN', targetType: 'ACCOUNT', targetId: 'thuthu01', ipAddress: '127.0.0.1' },
    { auditId: 2, occurredAt: hoursFromNow(-4), accountId: 1, action: 'LOGIN', targetType: 'ACCOUNT', targetId: 'sv001', ipAddress: '127.0.0.1' },
    { auditId: 3, occurredAt: hoursFromNow(-18), accountId: 8, action: 'UPDATE_POLICY:v1', targetType: 'POLICY', targetId: 'STUDENT_TEXTBOOK', ipAddress: '127.0.0.1' },
  ];

  return {
    blockOverdue: true,
    locations,
    titles,
    copies,
    readers,
    policies,
    accounts,
    passwords: Object.fromEntries(accounts.map((a) => [a.username, 'matkhau123'])),
    loans,
    reservations,
    history,
    audit,
    importLogs: [],
    sessions: {},
    nextIds: { copy: copies.length + 1, reader: readers.length + 1, account: accounts.length + 1, loan: loans.length + 1, reservation: 2, history: history.length + 1, audit: 4, policy: 5, importLog: 1 },
  };
}

function loadState() {
  try {
    const raw = sessionStorage.getItem(STORE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {}
  const s = createSeedState();
  saveState(s);
  return s;
}

function saveState(s) {
  try { sessionStorage.setItem(STORE_KEY, JSON.stringify(s)); } catch {}
}

export function resetDemoState() {
  const s = createSeedState();
  saveState(s);
  return s;
}

function makeErr(status, code, message) {
  const err = new Error(message);
  err.status = status;
  err.code = code;
  return err;
}

function policyFor(s, readerGroup, docType) {
  const candidates = s.policies
    .filter((p) => p.readerGroup === readerGroup && p.docType === docType && new Date(p.effectiveFrom).getTime() <= Date.now())
    .sort((a, b) => b.version - a.version);
  return candidates[0] || s.policies.find((p) => p.readerGroup === readerGroup && p.docType === docType);
}

function pushHistory(s, event) {
  s.history.unshift({
    eventId: s.nextIds.history++,
    occurredAt: new Date().toISOString(),
    ...event,
  });
}

function enrichHistory(s, h) {
  const copy = (h.copyId != null ? s.copies.find((c) => c.copyId === h.copyId) : null)
    || (h.barcode ? s.copies.find((c) => c.barcode === h.barcode) : null);
  const title = copy ? s.titles.find((t) => t.titleId === copy.titleId) : null;
  const actor = h.performedBy ? s.accounts.find((a) => a.username === h.performedBy) : null;
  return {
    ...h,
    title: title?.title || null,
    performedByName: actor?.displayName || h.performedBy || null,
  };
}

function pushAudit(s, accountId, action, targetType, targetId) {
  s.audit.unshift({
    auditId: s.nextIds.audit++,
    occurredAt: new Date().toISOString(),
    accountId,
    action,
    targetType,
    targetId: String(targetId || ''),
    ipAddress: '127.0.0.1',
  });
}

function formatLoan(s, l) {
  const c = s.copies.find((x) => x.copyId === l.copyId);
  const t = s.titles.find((x) => x.titleId === c?.titleId);
  const r = s.readers.find((x) => x.readerId === l.readerId);
  const p = policyFor(s, r?.readerGroup || 'STUDENT', t?.docType || 'TEXTBOOK');
  const overdue = l.status !== 'RETURNED' && new Date(l.dueAt).getTime() < Date.now();
  return {
    loanId: l.loanId,
    code: l.code,
    copyId: l.copyId,
    titleId: t?.titleId,
    isbn: t?.isbn,
    title: t?.title,
    barcode: c?.barcode,
    readerId: r?.readerId,
    readerCode: r?.readerCode,
    readerName: r?.fullName,
    borrowedAt: fmtDate(l.borrowedAt),
    dueAt: fmtDate(l.dueAt),
    renewCount: l.renewCount || 0,
    maxRenewals: p?.maxRenewals ?? 0,
    overdue,
    status: overdue ? 'OVERDUE' : l.status,
    statusLabel: overdue ? 'Quá hạn' : (LOAN_LABEL[l.status] || l.status),
  };
}

function formatReservation(s, x) {
  const c = s.copies.find((cp) => cp.copyId === x.copyId);
  const t = s.titles.find((tt) => tt.titleId === c?.titleId);
  return {
    reservationId: x.reservationId,
    code: x.code,
    copyId: x.copyId,
    titleId: t?.titleId,
    isbn: t?.isbn,
    title: t?.title,
    barcode: c?.barcode,
    reservedAt: fmtDateTime(x.reservedAt),
    expiresAt: fmtDateTime(x.expiresAt),
    status: x.status,
    statusLabel: RES_LABEL[x.status] || x.status,
  };
}

function requireUser(s, token) {
  const entry = s.sessions[token];
  if (entry == null) throw makeErr(401, 'UNAUTHORIZED', 'Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại.');
  const now = Date.now();
  const isObj = typeof entry === 'object';
  const accId = sessionAccountId(entry);
  if (isObj && entry.lastSeen != null && now - entry.lastSeen > SESSION_IDLE_MS) {
    delete s.sessions[token];
    saveState(s);
    throw makeErr(401, 'UNAUTHORIZED', 'Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại.');
  }
  const acc = s.accounts.find((a) => a.accountId === accId);
  if (!acc || !acc.active) throw makeErr(401, 'UNAUTHORIZED', 'Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại.');
  if (!isObj || entry.lastSeen == null || now - entry.lastSeen > 60000) {
    s.sessions[token] = { accountId: acc.accountId, lastSeen: now };
    saveState(s);
  }
  return acc;
}

function requireRoles(s, token, roles) {
  const u = requireUser(s, token);
  if (!roles.includes(u.role)) throw makeErr(403, 'FORBIDDEN', 'Tài khoản không có quyền dùng chức năng này.');
  return u;
}

function hasActiveLoanOfTitle(s, readerId, titleId) {
  return s.loans.some((l) => {
    if (l.readerId !== readerId || l.status === 'RETURNED') return false;
    const c = s.copies.find((x) => x.copyId === l.copyId);
    return c?.titleId === titleId;
  });
}

function hasActiveReservationOfTitle(s, readerId, titleId, excludeResId = null) {
  const now = Date.now();
  return s.reservations.some((x) => {
    if (x.readerId !== readerId || x.status !== 'RESERVED') return false;
    if (excludeResId != null && x.reservationId === excludeResId) return false;
    if (new Date(x.expiresAt).getTime() <= now) return false;
    const c = s.copies.find((cp) => cp.copyId === x.copyId);
    return c?.titleId === titleId;
  });
}

function titleHasActiveReservation(s, titleId) {
  const now = Date.now();
  return s.reservations.some((x) => {
    if (x.status !== 'RESERVED' || new Date(x.expiresAt).getTime() <= now) return false;
    const c = s.copies.find((cp) => cp.copyId === x.copyId);
    return c?.titleId === titleId;
  });
}

function dropSessions(s, accountId) {
  Object.keys(s.sessions).forEach((tok) => {
    if (sessionAccountId(s.sessions[tok]) === accountId) delete s.sessions[tok];
  });
}

function expireOverdueHoldsInState(s, performedBy = 'Bộ lập lịch') {
  const now = Date.now();
  const expired = [];
  for (const x of s.reservations) {
    if (x.status !== 'RESERVED') continue;
    if (new Date(x.expiresAt).getTime() > now) continue;
    x.status = 'EXPIRED';
    const c = s.copies.find((cp) => cp.copyId === x.copyId);
    if (c && c.status === 'RESERVED') c.status = 'AVAILABLE';
    const r = s.readers.find((rd) => rd.readerId === x.readerId);
    pushHistory(s, {
      eventType: 'EXPIRE_RESERVATION',
      copyId: x.copyId,
      readerId: x.readerId,
      readerCode: r?.readerCode || null,
      barcode: c?.barcode || null,
      refId: x.code,
      performedBy,
      detail: 'Quá thời hạn giữ sách',
    });
    expired.push(x.code);
  }
  return expired;
}

function countActiveForReader(s, readerId, docType, excludeResIds = []) {
  const excl = new Set(excludeResIds);
  const now = Date.now();
  const loanCount = s.loans.filter((l) => {
    if (l.readerId !== readerId || l.status === 'RETURNED') return false;
    const c = s.copies.find((x) => x.copyId === l.copyId);
    const t = s.titles.find((x) => x.titleId === c?.titleId);
    return t?.docType === docType;
  }).length;
  const resCount = s.reservations.filter((r) => {
    if (r.readerId !== readerId || r.status !== 'RESERVED') return false;
    if (excl.has(r.reservationId)) return false;
    if (new Date(r.expiresAt).getTime() <= now) return false;
    const c = s.copies.find((x) => x.copyId === r.copyId);
    const t = s.titles.find((x) => x.titleId === c?.titleId);
    return t?.docType === docType;
  }).length;
  return loanCount + resCount;
}

function hasOverdueLoan(s, readerId) {
  return s.loans.some((l) => l.readerId === readerId && l.status !== 'RETURNED' && new Date(l.dueAt).getTime() < Date.now());
}

function isCardExpired(r) {
  return String(r.cardExpiry) < isoDate(0);
}

function reconcileRows(s) {
  return s.titles.map((t) => {
    const cs = s.copies.filter((c) => c.titleId === t.titleId);
    let available = 0, reserved = 0, borrowed = 0, damaged = 0, lost = 0, readOnly = 0, valid = 0, bad = 0;
    for (const c of cs) {
      const hasRes = s.reservations.some((x) => x.copyId === c.copyId && x.status === 'RESERVED');
      const nLoan = s.loans.filter((l) => l.copyId === c.copyId && l.status !== 'RETURNED').length;
      if (c.usageMode === 'READ_ONLY') {
        readOnly++;
        if (c.status === 'DAMAGED') damaged++;
        else if (c.status === 'LOST') lost++;
        if (hasRes || nLoan > 0 || c.status === 'RESERVED' || c.status === 'BORROWED') bad++;
        continue;
      }
      if (c.status === 'AVAILABLE') available++;
      else if (c.status === 'RESERVED') reserved++;
      else if (c.status === 'BORROWED') borrowed++;
      else if (c.status === 'DAMAGED') damaged++;
      else if (c.status === 'LOST') lost++;
      if (c.status !== 'DAMAGED' && c.status !== 'LOST') valid++;
      if (nLoan > 1 || (c.status === 'RESERVED') !== hasRes || (c.status === 'BORROWED') !== (nLoan === 1)) bad++;
    }
    return {
      titleId: t.titleId,
      title: t.title,
      available,
      reserved,
      borrowed,
      damaged,
      lost,
      readOnly,
      valid,
      totalCopies: cs.length,
      bad,
      ok: available + reserved + borrowed === valid && bad === 0,
    };
  });
}

export async function demoApi(rawPath, { method = 'GET', body, token } = {}) {
  const s = loadState();
  const autoExpired = expireOverdueHoldsInState(s);
  if (autoExpired.length > 0) saveState(s);
  const url = new URL(rawPath, 'http://localhost');
  const p = url.pathname;
  const q = url.searchParams;

  if (p === '/api/demo/expire-holds' && method === 'POST') {
    const pastIso = new Date(Date.now() - 60000).toISOString();
    s.reservations.forEach((x) => {
      if (x.status === 'RESERVED') x.expiresAt = pastIso;
    });
    const codes = expireOverdueHoldsInState(s, 'Bộ lập lịch');
    saveState(s);
    return {
      count: codes.length,
      codes,
      message: codes.length
        ? `Bộ lập lịch đã hủy ${codes.length} phiếu đặt quá hạn: ${codes.join(', ')}.`
        : 'Hiện không có phiếu đặt nào đang giữ chỗ.',
    };
  }

  if (p === '/api/auth/login' && method === 'POST') {
    const uname = String(body?.username || '').trim().toLowerCase();
    const acc = s.accounts.find((a) => a.username === uname);
    if (!acc || !acc.active || s.passwords[uname] !== body?.password) {
      pushAudit(s, null, 'LOGIN_FAILED', 'ACCOUNT', uname.slice(0, 50));
      saveState(s);
      throw makeErr(401, 'UNAUTHORIZED', 'Tên đăng nhập hoặc mật khẩu không đúng.');
    }
    const t = `demo-${acc.accountId}-${Date.now()}`;
    s.sessions[t] = { accountId: acc.accountId, lastSeen: Date.now() };
    pushAudit(s, acc.accountId, 'LOGIN', 'ACCOUNT', acc.username);
    saveState(s);
    return { token: t, principal: { accountId: acc.accountId, username: acc.username, role: acc.role, readerId: acc.readerId, displayName: acc.displayName } };
  }
  if (p === '/api/auth/logout' && method === 'POST') {
    const accId = sessionAccountId(s.sessions[token]);
    if (accId) {
      const acc = s.accounts.find((a) => a.accountId === accId);
      pushAudit(s, accId, 'LOGOUT', 'ACCOUNT', acc?.username || String(accId));
      delete s.sessions[token];
      saveState(s);
    }
    return { ok: true };
  }
  if (p === '/api/auth/me' && method === 'GET') {
    const acc = requireUser(s, token);
    return { accountId: acc.accountId, username: acc.username, role: acc.role, readerId: acc.readerId, displayName: acc.displayName };
  }

  if (p === '/api/titles' && method === 'GET') {
    const kw = norm(q.get('q') || '');
    const docType = q.get('docType') || '';
    return s.titles
      .filter((t) => t.active)
      .filter((t) => !docType || t.docType === docType)
      .filter((t) => !kw || norm(`${t.titleId} ${t.title} ${t.authors} ${t.isbn}`).includes(kw))
      .map((t) => {
        const cs = s.copies.filter((c) => c.titleId === t.titleId);
        const borrowable = cs.filter((c) => c.usageMode === 'BORROWABLE' && c.status !== 'DAMAGED' && c.status !== 'LOST');
        const avail = borrowable.filter((c) => c.status === 'AVAILABLE');
        const locIds = [...new Set(cs.map((c) => c.locationId))];
        const locs = locIds.map((id) => s.locations.find((l) => l.locationId === id)).filter(Boolean)
          .map((l) => `${l.branch} - ${l.room} - giá ${l.shelfCode}`);
        return {
          title: t,
          locations: locs,
          borrowableCount: borrowable.length,
          availableCount: avail.length,
          readOnlyOnly: cs.length > 0 && cs.every((c) => c.usageMode === 'READ_ONLY'),
        };
      });
  }

  const holdingsMatch = p.match(/^\/api\/titles\/([^/]+)\/holdings$/);
  if (holdingsMatch && method === 'GET') {
    const titleId = decodeURIComponent(holdingsMatch[1]);
    const t = s.titles.find((x) => x.titleId === titleId);
    if (!t || !t.active) throw makeErr(404, 'MSG 01', 'Đầu sách không tồn tại hoặc đã ngừng lưu hành. Vui lòng kiểm tra lại danh mục.');
    const cs = s.copies.filter((c) => c.titleId === t.titleId);
    const borrowable = cs.filter((c) => c.usageMode === 'BORROWABLE' && c.status !== 'DAMAGED' && c.status !== 'LOST');
    const avail = borrowable.filter((c) => c.status === 'AVAILABLE');
    const locIds = [...new Set(cs.map((c) => c.locationId))];
    const locs = locIds.map((id) => s.locations.find((l) => l.locationId === id)).filter(Boolean)
      .map((l) => `${l.branch} - ${l.room} - giá ${l.shelfCode}`);
    const statusMap = {
      AVAILABLE: 'Sẵn sàng',
      RESERVED: 'Đang giữ chỗ',
      BORROWED: 'Đang mượn',
      DAMAGED: 'Hư hỏng',
      LOST: 'Mất',
    };
    const copies = cs.map((c) => {
      const loc = s.locations.find((l) => l.locationId === c.locationId) || null;
      const activeLoan = s.loans.find((l) => l.copyId === c.copyId && l.status !== 'RETURNED');
      const activeRes = s.reservations.find((r) => r.copyId === c.copyId && r.status === 'RESERVED');
      const isReadOnlyAvail = c.usageMode === 'READ_ONLY' && c.status === 'AVAILABLE';
      return {
        copyId: c.copyId,
        barcode: c.barcode,
        usageMode: c.usageMode,
        status: c.status,
        displayStatus: isReadOnlyAvail ? 'READ_ONLY' : c.status,
        statusLabel: isReadOnlyAvail ? 'Chỉ đọc tại chỗ' : (statusMap[c.status] || c.status),
        location: loc,
        expectedDue: activeLoan ? fmtDate(activeLoan.dueAt) : null,
        overdue: activeLoan ? new Date(activeLoan.dueAt).getTime() < Date.now() : false,
        holdExpiresAt: activeRes ? fmtDateTime(activeRes.expiresAt) : null,
      };
    });
    return {
      title: t,
      locations: locs,
      borrowableCount: borrowable.length,
      availableCount: avail.length,
      readOnlyOnly: cs.length > 0 && cs.every((c) => c.usageMode === 'READ_ONLY'),
      copies,
    };
  }

  if (p.startsWith('/api/reservations/preview/') && method === 'GET') {
    const u = requireRoles(s, token, ['READER']);
    const titleId = decodeURIComponent(p.split('/').pop());
    const t = s.titles.find((x) => x.titleId === titleId);
    if (!t || !t.active) throw makeErr(404, 'MSG 01', 'Đầu sách không tồn tại hoặc đã ngừng lưu hành. Vui lòng kiểm tra lại danh mục.');
    const cs = s.copies.filter((c) => c.titleId === titleId);
    const borrowable = cs.filter((c) => c.usageMode === 'BORROWABLE' && c.status !== 'DAMAGED' && c.status !== 'LOST');
    const availableCount = borrowable.filter((c) => c.status === 'AVAILABLE').length;
    const readOnlyOnly = cs.length > 0 && cs.every((c) => c.usageMode === 'READ_ONLY');
    const locIds = [...new Set((borrowable.length ? borrowable : cs).map((c) => c.locationId))];
    const locations = locIds.map((id) => s.locations.find((l) => l.locationId === id)).filter(Boolean).map((l) => `${l.room} · giá ${l.shelfCode}`);
    const firstLoc = s.locations.find((l) => l.locationId === (borrowable[0]?.locationId || cs[0]?.locationId));
    const reader = s.readers.find((x) => x.readerId === u.readerId);
    const pol = policyFor(s, reader?.readerGroup || 'STUDENT', t.docType);
    return {
      titleId: t.titleId,
      isbn: t.isbn,
      title: t.title,
      authors: t.authors,
      publisher: t.publisher,
      publishYear: t.publishYear,
      docType: DOC_LABEL[t.docType],
      pickupCounter: firstLoc?.pickupCounter || 'Quầy mượn trả tầng 2',
      holdHours: pol?.holdHours ?? 24,
      locations,
      availableCount,
      borrowableCount: borrowable.length,
      readOnlyOnly,
    };
  }
  if (p === '/api/reservations/me' && method === 'GET') {
    const u = requireRoles(s, token, ['READER']);
    return s.reservations
      .filter((x) => x.readerId === u.readerId)
      .sort((a, b) => b.reservationId - a.reservationId)
      .map((x) => formatReservation(s, x));
  }
  if (p === '/api/reservations' && method === 'POST') {
    const u = requireRoles(s, token, ['READER']);
    const r = s.readers.find((x) => x.readerId === u.readerId);
    const t = s.titles.find((x) => x.titleId === body?.titleId);
    if (!t || !t.active) throw makeErr(404, 'MSG 01', 'Đầu sách không tồn tại hoặc đã ngừng lưu hành. Vui lòng kiểm tra lại danh mục.');
    const cs = s.copies.filter((c) => c.titleId === t.titleId);
    if (cs.length > 0 && cs.every((c) => c.usageMode === 'READ_ONLY')) throw makeErr(409, 'MSG 02', 'Tài liệu này chỉ phục vụ đọc tại chỗ, không hỗ trợ đặt mượn về.');
    if (!r || r.cardStatus !== 'ACTIVE' || isCardExpired(r)) throw makeErr(409, 'MSG 03', 'Thẻ thư viện của bạn không còn hiệu lực hoặc đang bị khóa. Vui lòng liên hệ quầy thư viện.');
    if (hasActiveLoanOfTitle(s, r.readerId, t.titleId) || hasActiveReservationOfTitle(s, r.readerId, t.titleId)) {
      throw makeErr(409, 'MSG 04', 'Bạn đang mượn hoặc đã có phiếu đặt mượn còn hiệu lực cho đầu sách này.');
    }
    if (s.blockOverdue && hasOverdueLoan(s, r.readerId)) {
      throw makeErr(409, 'MSG 05', 'Bạn đang có tài liệu quá hạn chưa trả. Vui lòng trả sách tại quầy trước khi đặt mượn mới.');
    }
    const pol = policyFor(s, r.readerGroup, t.docType);
    if (countActiveForReader(s, r.readerId, t.docType) >= pol.maxItems) {
      throw makeErr(409, 'MSG 06', `Bạn đã đạt hạn mức tối đa (${pol.maxItems} cuốn) cho nhóm tài liệu này. Vui lòng trả bớt hoặc hủy phiếu đặt mượn cũ.`);
    }
    const copy = cs.find((c) => c.usageMode === 'BORROWABLE' && c.status === 'AVAILABLE');
    if (!copy) throw makeErr(409, 'MSG 07', 'Đầu sách hiện đã hết bản sách có thể đặt mượn. Vui lòng thử lại khi có bản sách được trả.');
    copy.status = 'RESERVED';
    const resId = s.nextIds.reservation++;
    const code = `PD${String(resId).padStart(4, '0')}`;
    const loc = s.locations.find((l) => l.locationId === copy.locationId);
    const exp = hoursFromNow(pol.holdHours || 24);
    s.reservations.push({ reservationId: resId, code, readerId: r.readerId, copyId: copy.copyId, reservedAt: new Date().toISOString(), expiresAt: exp, status: 'RESERVED' });
    pushHistory(s, { eventType: 'RESERVE', copyId: copy.copyId, readerId: r.readerId, readerCode: r.readerCode, barcode: copy.barcode, refId: code, performedBy: u.username, detail: `Giữ ${pol.holdHours} giờ` });
    saveState(s);
    return { code: 'MSG 09', message: `Đặt mượn thành công! Mã phiếu: ${code}. Vui lòng đến ${loc?.pickupCounter || 'Quầy mượn trả tầng 2'} trước ${fmtDateTime(exp)} để làm thủ tục nhận tài liệu.` };
  }
  if (/^\/api\/reservations\/\d+\/cancel$/.test(p) && method === 'POST') {
    const u = requireRoles(s, token, ['READER']);
    const id = +p.split('/')[3];
    const x = s.reservations.find((r) => r.reservationId === id && r.readerId === u.readerId);
    if (!x || x.status !== 'RESERVED') throw makeErr(409, 'MSG 11', 'Không thể hủy vì phiếu đặt mượn đã được nhận sách, đã hủy hoặc đã hết hạn.');
    x.status = 'CANCELLED';
    const c = s.copies.find((cp) => cp.copyId === x.copyId);
    if (c && c.status === 'RESERVED') c.status = 'AVAILABLE';
    const r = s.readers.find((rd) => rd.readerId === u.readerId);
    pushHistory(s, { eventType: 'CANCEL_RESERVATION', copyId: x.copyId, readerId: u.readerId, readerCode: r?.readerCode, barcode: c?.barcode, refId: x.code, performedBy: u.username, detail: 'Độc giả hủy' });
    saveState(s);
    return { code: 'MSG 10', message: 'Hủy phiếu đặt mượn thành công.' };
  }

  if (p.startsWith('/api/circulation/readers/') && method === 'GET') {
    requireRoles(s, token, ['LIBRARIAN']);
    const code = decodeURIComponent(p.split('/').pop()).trim().toUpperCase();
    const r = s.readers.find((x) => x.readerCode === code);
    if (!r) throw makeErr(404, 'MSG 12', 'Không tìm thấy thông tin độc giả. Vui lòng kiểm tra lại mã thẻ.');
    if (r.cardStatus !== 'ACTIVE' || isCardExpired(r)) throw makeErr(409, 'MSG 13', 'Thẻ độc giả đã hết hạn hoặc đang bị khóa. Không thể lập phiếu mượn.');
    if (s.blockOverdue && hasOverdueLoan(s, r.readerId)) throw makeErr(409, 'MSG 14', 'Độc giả đang có tài liệu quá hạn chưa trả. Vui lòng trả sách trước khi lập phiếu mới.');
    const held = s.reservations.filter((x) => x.readerId === r.readerId && x.status === 'RESERVED').map((x) => formatReservation(s, x));
    const quotas = ['TEXTBOOK', 'REFERENCE'].map((dt) => {
      const pol = policyFor(s, r.readerGroup, dt);
      const used = countActiveForReader(s, r.readerId, dt);
      return { label: DOC_LABEL[dt], max: pol.maxItems, remaining: Math.max(0, pol.maxItems - used) };
    });
    return {
      readerId: r.readerId,
      readerCode: r.readerCode,
      fullName: r.fullName,
      groupLabel: GROUP_LABEL[r.readerGroup],
      cardExpiry: r.cardExpiry,
      quotas,
      held,
    };
  }
  if (p === '/api/circulation/items' && method === 'POST') {
    requireRoles(s, token, ['LIBRARIAN']);
    const r = s.readers.find((x) => x.readerId === body?.readerId);
    const items = body?.items || [];
    const bc = String(body?.barcode || '').trim().toUpperCase();
    const c = s.copies.find((x) => x.barcode === bc);
    if (!r) throw makeErr(404, 'MSG 12', 'Không tìm thấy thông tin độc giả. Vui lòng kiểm tra lại mã thẻ.');
    if (!c || items.some((i) => i.copyId === c.copyId)) {
      throw makeErr(409, 'MSG 15', 'Mã bản sách không tồn tại hoặc đã có trong danh sách hiện tại.');
    }
    if (c.usageMode === 'READ_ONLY') throw makeErr(409, 'MSG 16', 'Bản sách này chỉ phục vụ đọc tại chỗ, không được mượn về.');
    let heldBySelf = null;
    if (c.status === 'RESERVED') {
      const activeRes = s.reservations.find((x) => x.copyId === c.copyId && x.status === 'RESERVED');
      if (!activeRes || new Date(activeRes.expiresAt).getTime() <= Date.now()) {
        throw makeErr(409, 'MSG 17', `Bản sách ${bc} hiện đang ở trạng thái Hết hạn giữ sách hoặc phiếu đặt mượn đã hết hạn giữ sách, không thể lập mượn.`);
      }
      if (activeRes.readerId !== r.readerId) {
        throw makeErr(409, 'MSG 17', `Bản sách ${bc} hiện đang ở trạng thái Đang giữ chỗ cho người khác hoặc phiếu đặt mượn đã hết hạn giữ sách, không thể lập mượn.`);
      }
      heldBySelf = activeRes;
    } else if (c.status !== 'AVAILABLE') {
      const stLabel = COPY_STATUS_LABEL[c.status] || c.status;
      throw makeErr(409, 'MSG 17', `Bản sách ${bc} hiện đang ở trạng thái ${stLabel} hoặc phiếu đặt mượn đã hết hạn giữ sách, không thể lập mượn.`);
    }
    const t = s.titles.find((x) => x.titleId === c.titleId);
    const resId = heldBySelf?.reservationId || null;
    const sameTitleInItems = items.some((i) => s.copies.find((cp) => cp.copyId === i.copyId)?.titleId === t.titleId);
    if (hasActiveLoanOfTitle(s, r.readerId, t.titleId) || hasActiveReservationOfTitle(s, r.readerId, t.titleId, resId) || sameTitleInItems) {
      throw makeErr(409, 'MSG 18', 'Độc giả đang mượn hoặc đã giữ một bản sách khác của cùng đầu sách này.');
    }
    const pol = policyFor(s, r.readerGroup, t.docType);
    const allItems = [...items, { copyId: c.copyId, reservationId: resId }];
    const exclResIds = allItems.map((i) => i.reservationId).filter(Boolean);
    const currentUsed = countActiveForReader(s, r.readerId, t.docType, exclResIds);
    const adding = allItems.filter((i) => {
      const cp = s.copies.find((x) => x.copyId === i.copyId);
      return cp?.titleId && s.titles.find((tt) => tt.titleId === cp.titleId)?.docType === t.docType;
    }).length;
    if (currentUsed + adding > pol.maxItems) {
      throw makeErr(409, 'MSG 19', `Số lượng vượt quá hạn mức cho phép (${pol.maxItems} cuốn) của nhóm ${GROUP_LABEL[r.readerGroup]}.`);
    }
    return {
      copyId: c.copyId,
      barcode: c.barcode,
      titleId: t.titleId,
      title: t.title,
      docTypeLabel: DOC_LABEL[t.docType],
      expectedDue: fmtDate(daysFromNow(pol.loanDays)),
      reservationId: resId,
      reservationCode: heldBySelf?.code || null,
    };
  }
  if (p === '/api/circulation/loans' && method === 'POST') {
    const u = requireRoles(s, token, ['LIBRARIAN']);
    const items = body?.items || [];
    if (!items.length) throw makeErr(400, 'MSG 20', 'Vui lòng thêm ít nhất 01 bản sách hợp lệ trước khi xác nhận.');
    const seenCopies = new Set();
    for (const it of items) {
      if (seenCopies.has(it.copyId)) throw makeErr(409, 'MSG 15', 'Mã bản sách không tồn tại hoặc đã có trong danh sách hiện tại.');
      seenCopies.add(it.copyId);
    }
    const r = s.readers.find((x) => x.readerId === body?.readerId);
    if (!r) throw makeErr(404, 'MSG 12', 'Không tìm thấy thông tin độc giả. Vui lòng kiểm tra lại mã thẻ.');
    if (r.cardStatus !== 'ACTIVE' || isCardExpired(r)) throw makeErr(409, 'MSG 13', 'Thẻ độc giả đã hết hạn hoặc đang bị khóa. Không thể lập phiếu mượn.');
    if (s.blockOverdue && hasOverdueLoan(s, r.readerId)) throw makeErr(409, 'MSG 14', 'Độc giả đang có tài liệu quá hạn chưa trả. Vui lòng trả sách trước khi lập phiếu mới.');

    // BR 05: Kiểm tra toàn bộ danh sách trước khi ghi bất kỳ thay đổi nào
    const nowMs = Date.now();
    const resolved = [];
    for (const it of items) {
      const c = s.copies.find((x) => x.copyId === it.copyId);
      if (!c) throw makeErr(409, 'MSG 21', 'Bản sách vừa thay đổi trạng thái. Giao dịch đã hủy; vui lòng gỡ bản sách này khỏi danh sách để xác nhận lại các bản sách còn lại.');
      let res = null;
      if (it.reservationId != null) {
        res = s.reservations.find((x) => x.reservationId === it.reservationId);
        const ok = c.status === 'RESERVED' && res && res.status === 'RESERVED'
          && res.copyId === c.copyId && res.readerId === r.readerId
          && new Date(res.expiresAt).getTime() > nowMs;
        if (!ok) {
          throw makeErr(409, 'MSG 21', `Bản sách ${c.barcode} vừa thay đổi trạng thái. Giao dịch đã hủy; vui lòng gỡ bản sách này khỏi danh sách để xác nhận lại các bản sách còn lại.`);
        }
      } else if (c.status !== 'AVAILABLE' || c.usageMode !== 'BORROWABLE') {
        throw makeErr(409, 'MSG 21', `Bản sách ${c.barcode} vừa thay đổi trạng thái. Giao dịch đã hủy; vui lòng gỡ bản sách này khỏi danh sách để xác nhận lại các bản sách còn lại.`);
      }
      const t = s.titles.find((x) => x.titleId === c.titleId);
      resolved.push({ it, c, t, res });
    }

    const seenTitles = new Set();
    for (const { it, t } of resolved) {
      if (seenTitles.has(t.titleId) || hasActiveLoanOfTitle(s, r.readerId, t.titleId) || hasActiveReservationOfTitle(s, r.readerId, t.titleId, it.reservationId || null)) {
        throw makeErr(409, 'MSG 18', 'Độc giả đang mượn hoặc đã giữ một bản sách khác của cùng đầu sách này.');
      }
      seenTitles.add(t.titleId);
    }

    const exclResIds = resolved.map((x) => x.it.reservationId).filter(Boolean);
    const docTypes = [...new Set(resolved.map((x) => x.t.docType))];
    for (const dt of docTypes) {
      const pol = policyFor(s, r.readerGroup, dt);
      const currentUsed = countActiveForReader(s, r.readerId, dt, exclResIds);
      const adding = resolved.filter((x) => x.t.docType === dt).length;
      if (currentUsed + adding > pol.maxItems) {
        throw makeErr(409, 'MSG 19', `Số lượng vượt quá hạn mức cho phép (${pol.maxItems} cuốn) của nhóm ${GROUP_LABEL[r.readerGroup]}.`);
      }
    }

    const codes = [];
    const dues = [];
    for (const { it, c, t, res } of resolved) {
      const pol = policyFor(s, r.readerGroup, t.docType);
      const dueIso = daysFromNow(pol.loanDays);
      c.status = 'BORROWED';
      if (res) res.status = 'FULFILLED';
      const loanId = s.nextIds.loan++;
      const code = `PM${String(loanId).padStart(4, '0')}`;
      s.loans.push({ loanId, code, readerId: r.readerId, copyId: c.copyId, policyId: pol.policyId, borrowedAt: new Date().toISOString(), dueAt: dueIso, renewCount: 0, status: 'ON_LOAN' });
      pushHistory(s, { eventType: 'LOAN', copyId: c.copyId, readerId: r.readerId, readerCode: r.readerCode, barcode: c.barcode, refId: code, performedBy: u.username, detail: it.reservationId ? `Nhận sách từ phiếu đặt ${res?.code || ''}`.trim() : 'Mượn trực tiếp tại quầy' });
      codes.push(code);
      dues.push(resolved.length === 1 ? fmtDate(dueIso) : `${fmtDate(dueIso)} (${c.barcode})`);
    }
    saveState(s);
    return { code: 'MSG 23', message: `Lập phiếu mượn thành công! Mã phiếu: ${codes.join(', ')}. Hạn trả: ${dues.join('; ')}.` };
  }
  if (p === '/api/circulation/loans/active' && method === 'GET') {
    requireRoles(s, token, ['LIBRARIAN', 'MANAGER']);
    return s.loans.filter((l) => l.status !== 'RETURNED').sort((a, b) => new Date(a.dueAt) - new Date(b.dueAt)).map((l) => formatLoan(s, l));
  }
  if (p === '/api/circulation/me/loans' && method === 'GET') {
    const u = requireRoles(s, token, ['READER']);
    return s.loans.filter((l) => l.readerId === u.readerId).sort((a, b) => b.loanId - a.loanId).map((l) => formatLoan(s, l));
  }
  if (/^\/api\/circulation\/(me\/)?loans\/\d+\/renew$/.test(p) && method === 'POST') {
    const u = requireRoles(s, token, ['READER', 'LIBRARIAN']);
    const id = +p.split('/').slice(-2)[0];
    const l = s.loans.find((x) => x.loanId === id);
    if (!l || l.status === 'RETURNED') throw makeErr(404, 'RENEW_CLOSED', 'Phiếu mượn đã đóng, không gia hạn được.');
    if (u.role === 'READER' && l.readerId !== u.readerId) throw makeErr(403, 'FORBIDDEN', 'Bạn chỉ gia hạn được phiếu mượn của mình.');
    const r = s.readers.find((x) => x.readerId === l.readerId);
    if (!r || r.cardStatus !== 'ACTIVE' || isCardExpired(r)) {
      throw makeErr(409, 'RENEW_CARD', 'Thẻ độc giả đã hết hạn hoặc đang bị khóa. Không thể gia hạn.');
    }
    if (new Date(l.dueAt).getTime() < Date.now()) {
      throw makeErr(409, 'RENEW_OVERDUE', 'Phiếu mượn đã quá hạn, không thể gia hạn. Vui lòng mang sách đến quầy để trả.');
    }
    if (s.blockOverdue && hasOverdueLoan(s, r.readerId)) {
      throw makeErr(409, 'RENEW_OVERDUE', 'Độc giả đang có tài liệu quá hạn chưa trả. Vui lòng trả sách trước khi gia hạn.');
    }
    const c = s.copies.find((x) => x.copyId === l.copyId);
    const t = s.titles.find((x) => x.titleId === c.titleId);
    const pol = policyFor(s, r.readerGroup, t.docType);
    if ((l.renewCount || 0) >= pol.maxRenewals) {
      throw makeErr(409, 'RENEW_LIMIT', `Đã gia hạn tối đa ${pol.maxRenewals} lần theo quy định hiện hành.`);
    }
    if (titleHasActiveReservation(s, t.titleId)) {
      throw makeErr(409, 'RENEW_RESERVED', 'Đầu sách đang có người đặt mượn, không gia hạn được.');
    }
    l.renewCount = (l.renewCount || 0) + 1;
    l.dueAt = new Date(new Date(l.dueAt).getTime() + (pol.renewDays || 7) * 86400000).toISOString();
    pushHistory(s, { eventType: 'RENEW', copyId: c.copyId, readerId: r.readerId, readerCode: r.readerCode, barcode: c.barcode, refId: l.code, performedBy: u.username, detail: `Gia hạn lần ${l.renewCount}, thêm ${pol.renewDays} ngày, hạn mới ${fmtDate(l.dueAt)}` });
    saveState(s);
    return { code: 'RENEWED', message: `Gia hạn thành công phiếu ${l.code}. Hạn trả mới: ${fmtDate(l.dueAt)}.` };
  }
  if (p === '/api/circulation/returns' && method === 'POST') {
    const u = requireRoles(s, token, ['LIBRARIAN']);
    const bc = String(body?.barcode || '').trim().toUpperCase();
    const cond = body?.condition || 'AVAILABLE';
    if (!['AVAILABLE', 'DAMAGED', 'LOST'].includes(cond)) {
      throw makeErr(400, 'INVALID', 'Tình trạng sau khi trả chỉ là bình thường, hư hỏng hoặc mất.');
    }
    const c = s.copies.find((x) => x.barcode === bc);
    const l = c && s.loans.find((x) => x.copyId === c.copyId && x.status !== 'RETURNED');
    if (!l) throw makeErr(404, 'NOT_FOUND', `Không có phiếu mượn đang mở cho mã bản ${bc}.`);
    const r = s.readers.find((x) => x.readerId === l.readerId);
    l.status = 'RETURNED';
    c.status = cond;
    const condText = cond === 'DAMAGED' ? 'Hư hỏng' : cond === 'LOST' ? 'Mất' : 'Bình thường';
    pushHistory(s, { eventType: 'RETURN', copyId: c.copyId, readerId: r.readerId, readerCode: r.readerCode, barcode: c.barcode, refId: l.code, performedBy: u.username, detail: `Trả sách (${condText})` });
    saveState(s);
    return { code: 'RETURNED', message: `Đã ghi nhận trả bản ${c.barcode} (${condText}).` };
  }
  if (p === '/api/circulation/reconcile' && method === 'GET') {
    requireRoles(s, token, ['LIBRARIAN', 'MANAGER']);
    return reconcileRows(s);
  }

  if (p === '/api/history/stats' && method === 'GET') {
    requireRoles(s, token, ['LIBRARIAN', 'MANAGER']);
    const today = isoDate(0);
    const todayCount = s.history.filter((h) => h.occurredAt.slice(0, 10) === today).length;
    return { todayCount, totalCount: s.history.length };
  }
  if (p === '/api/history/me' && method === 'GET') {
    const u = requireRoles(s, token, ['READER']);
    return s.history.filter((h) => h.readerId === u.readerId).map((h) => enrichHistory(s, h));
  }
  if (p === '/api/history/audit' && method === 'GET') {
    requireRoles(s, token, ['ADMIN']);
    return s.audit;
  }
  if (p === '/api/history' && method === 'GET') {
    requireRoles(s, token, ['LIBRARIAN', 'MANAGER']);
    const kw = norm(q.get('q') || '');
    const et = q.get('eventType') || '';
    const offset = +(q.get('offset') || 0);
    const limit = +(q.get('limit') || 50);
    return s.history
      .filter((h) => !et || h.eventType === et)
      .filter((h) => !kw || norm(`${h.readerCode || ''} ${h.barcode || ''} ${h.refId || ''} ${h.detail || ''}`).includes(kw))
      .slice(offset, offset + limit)
      .map((h) => enrichHistory(s, h));
  }

  if (p === '/api/policies/public' && method === 'GET') {
    const current = [];
    for (const rg of ['STUDENT', 'LECTURER']) {
      for (const dt of ['TEXTBOOK', 'REFERENCE']) {
        const list = s.policies.filter((x) => x.readerGroup === rg && x.docType === dt).sort((a, b) => b.version - a.version);
        const applied = list.find((x) => new Date(x.effectiveFrom).getTime() <= Date.now()) || list[0];
        if (applied) current.push(applied);
      }
    }
    return { blockOverdue: s.blockOverdue, current };
  }
  if (p === '/api/policies' && method === 'GET') {
    requireRoles(s, token, ['MANAGER']);
    const current = [];
    for (const rg of ['STUDENT', 'LECTURER']) {
      for (const dt of ['TEXTBOOK', 'REFERENCE']) {
        const list = s.policies.filter((x) => x.readerGroup === rg && x.docType === dt).sort((a, b) => b.version - a.version);
        const applied = list.find((x) => new Date(x.effectiveFrom).getTime() <= Date.now()) || list[0];
        current.push({ readerGroup: rg, docType: dt, latest: list[0], applied });
      }
    }
    return { blockOverdue: s.blockOverdue, current, versions: [...s.policies].sort((a, b) => b.policyId - a.policyId) };
  }
  if (p === '/api/policies/block-overdue' && method === 'PUT') {
    const u = requireRoles(s, token, ['MANAGER']);
    s.blockOverdue = !!body?.enabled;
    pushHistory(s, {
      eventType: 'POLICY_CHANGE',
      copyId: null,
      readerId: null,
      readerCode: null,
      barcode: null,
      refId: null,
      performedBy: u.username,
      detail: `Chặn khi còn sách quá hạn: ${s.blockOverdue ? 'bật' : 'tắt'}`,
    });
    pushAudit(s, u.accountId, `SET_BLOCK_OVERDUE:${s.blockOverdue}`, 'system_setting', 'block_overdue');
    saveState(s);
    return { enabled: s.blockOverdue, blockOverdue: s.blockOverdue };
  }
  if (p === '/api/policies' && method === 'POST') {
    const u = requireRoles(s, token, ['MANAGER']);
    const rg = body?.readerGroup;
    const dt = body?.docType;
    const maxItems = Number(body?.maxItems);
    const loanDays = Number(body?.loanDays);
    const maxRenewals = Number(body?.maxRenewals);
    const renewDays = Number(body?.renewDays);
    const holdHours = Number(body?.holdHours);
    const eff = body?.effectiveFrom ? String(body.effectiveFrom).trim() : isoDate(0);
    const validEff = isValidIsoDate(eff) || !Number.isNaN(Date.parse(eff));
    if (
      !['STUDENT', 'LECTURER'].includes(rg)
      || !['TEXTBOOK', 'REFERENCE'].includes(dt)
      || !Number.isInteger(maxItems) || maxItems <= 0
      || !Number.isInteger(loanDays) || loanDays <= 0
      || !Number.isInteger(maxRenewals) || maxRenewals < 0
      || !Number.isInteger(renewDays) || renewDays <= 0
      || !Number.isInteger(holdHours) || holdHours <= 0
      || !eff || !validEff
    ) {
      throw makeErr(400, 'INVALID', 'Giá trị không hợp lệ: các ô phải là số dương và có ngày áp dụng.');
    }
    const same = s.policies.filter((x) => x.readerGroup === rg && x.docType === dt);
    const nextVer = same.reduce((m, x) => Math.max(m, x.version), 0) + 1;
    const np = {
      policyId: s.nextIds.policy++,
      readerGroup: rg,
      docType: dt,
      maxItems,
      loanDays,
      maxRenewals,
      renewDays,
      holdHours,
      version: nextVer,
      effectiveFrom: eff,
    };
    s.policies.push(np);
    pushHistory(s, { eventType: 'POLICY_CHANGE', copyId: null, readerId: null, readerCode: null, barcode: null, refId: `v${nextVer}`, performedBy: u.username, detail: `${GROUP_LABEL[np.readerGroup]} - ${DOC_LABEL[np.docType]}` });
    pushAudit(s, u.accountId, `UPDATE_POLICY:v${nextVer}`, 'POLICY', `${np.readerGroup}_${np.docType}`);
    saveState(s);
    return np;
  }

  if (p === '/api/catalog/locations' && method === 'GET') {
    requireRoles(s, token, ['LIBRARIAN']);
    return s.locations;
  }
  if (p === '/api/catalog/locations' && method === 'POST') {
    const u = requireRoles(s, token, ['LIBRARIAN']);
    const id = String(body?.locationId || '').trim().toUpperCase();
    if (!id || s.locations.some((l) => l.locationId === id)) throw makeErr(409, 'DUP', 'Mã vị trí không hợp lệ hoặc đã tồn tại.');
    const loc = { ...body, locationId: id };
    s.locations.push(loc);
    pushAudit(s, u.accountId, 'CREATE_LOCATION', 'LOCATION', id);
    saveState(s);
    return loc;
  }
  if (p === '/api/catalog/titles' && method === 'GET') {
    requireRoles(s, token, ['LIBRARIAN']);
    const kw = norm(q.get('q') || '');
    return s.titles
      .filter((t) => {
        if (!kw) return true;
        const bcs = s.copies.filter((c) => c.titleId === t.titleId).map((c) => c.barcode).join(' ');
        return norm(`${t.titleId} ${t.isbn} ${t.title} ${t.authors} ${bcs}`).includes(kw);
      })
      .map((t) => ({
        title: t,
        copies: s.copies.filter((c) => c.titleId === t.titleId).map((c) => ({ copy: c, location: s.locations.find((l) => l.locationId === c.locationId) })),
      }));
  }
  if (p === '/api/catalog/titles' && method === 'POST') {
    const u = requireRoles(s, token, ['LIBRARIAN']);
    const id = String(body?.titleId || '').trim().toUpperCase();
    if (!id || s.titles.some((t) => t.titleId === id)) throw makeErr(409, 'DUP', 'Mã đầu sách không hợp lệ hoặc đã tồn tại.');
    const t = { ...body, titleId: id };
    s.titles.push(t);
    pushAudit(s, u.accountId, 'CREATE_TITLE', 'TITLE', id);
    saveState(s);
    return t;
  }
  if (p.startsWith('/api/catalog/titles/') && p.endsWith('/copies') && method === 'POST') {
    const u = requireRoles(s, token, ['LIBRARIAN']);
    const tid = p.split('/')[4];
    const bc = String(body?.barcode || '').trim().toUpperCase();
    if (!bc || s.copies.some((c) => c.barcode === bc)) throw makeErr(409, 'DUP', 'Mã bản sách không hợp lệ hoặc đã tồn tại.');
    const c = { copyId: s.nextIds.copy++, titleId: tid, barcode: bc, locationId: body.locationId, usageMode: body.usageMode, status: 'AVAILABLE' };
    s.copies.push(c);
    pushAudit(s, u.accountId, 'CREATE_COPY', 'COPY', bc);
    saveState(s);
    return c;
  }
  if (p.startsWith('/api/catalog/titles/') && method === 'PUT') {
    const u = requireRoles(s, token, ['LIBRARIAN']);
    const tid = p.split('/').pop();
    const idx = s.titles.findIndex((t) => t.titleId === tid);
    if (idx < 0) throw makeErr(404, 'NOT_FOUND', 'Không tìm thấy đầu sách.');
    const nextActive = body?.active !== undefined ? !!body.active : s.titles[idx].active;
    if (!nextActive && s.copies.some((c) => c.titleId === tid && (c.status === 'RESERVED' || c.status === 'BORROWED'))) {
      throw makeErr(409, 'IN_USE', 'Đầu sách đang có bản sách được giữ chỗ hoặc đang mượn, không thể ngừng lưu hành.');
    }
    s.titles[idx] = { ...s.titles[idx], ...body, titleId: tid, active: nextActive };
    pushAudit(s, u.accountId, 'UPDATE_TITLE', 'TITLE', tid);
    saveState(s);
    return s.titles[idx];
  }
  if (p.startsWith('/api/catalog/copies/') && method === 'PUT') {
    const u = requireRoles(s, token, ['LIBRARIAN']);
    const cid = +p.split('/').pop();
    const c = s.copies.find((x) => x.copyId === cid);
    if (!c) throw makeErr(404, 'NOT_FOUND', 'Không tìm thấy bản sách.');
    const inUse = c.status === 'RESERVED' || c.status === 'BORROWED';
    if (inUse && (body.status !== c.status || body.usageMode !== c.usageMode)) {
      throw makeErr(409, 'IN_USE', `Bản sách ${c.barcode} đang ${COPY_STATUS_LABEL[c.status].toLowerCase()}. Chỉ đổi được vị trí; trạng thái đổi qua nghiệp vụ trả sách hoặc hủy phiếu đặt.`);
    }
    if (!inUse && (body.status === 'RESERVED' || body.status === 'BORROWED')) {
      throw makeErr(400, 'INVALID', 'Trạng thái Đang giữ chỗ, Đang mượn chỉ được đặt qua nghiệp vụ đặt mượn, lập phiếu.');
    }
    Object.assign(c, { locationId: body.locationId, usageMode: body.usageMode, status: body.status });
    pushAudit(s, u.accountId, `UPDATE_COPY:${c.status}`, 'COPY', c.barcode);
    saveState(s);
    return c;
  }

  if (p === '/api/readers' && method === 'GET') {
    requireRoles(s, token, ['LIBRARIAN', 'ADMIN']);
    const kw = norm(q.get('q') || '');
    return s.readers.filter((r) => !kw || norm(`${r.readerCode} ${r.fullName} ${r.email}`).includes(kw));
  }
  if (p === '/api/readers' && method === 'POST') {
    const u = requireRoles(s, token, ['LIBRARIAN']);
    const rc = String(body?.readerCode || '').trim().toUpperCase();
    const fullName = String(body?.fullName || '').trim();
    const email = body?.email != null ? String(body.email).trim() : '';
    const readerGroup = body?.readerGroup;
    const cardStatus = body?.cardStatus;
    const cardExpiry = String(body?.cardExpiry || '').trim();
    if (!rc) throw makeErr(400, 'INVALID', 'Vui lòng nhập mã độc giả.');
    if (!fullName) throw makeErr(400, 'INVALID', 'Vui lòng nhập họ tên.');
    if (!['STUDENT', 'LECTURER'].includes(readerGroup) || !['ACTIVE', 'LOCKED', 'EXPIRED'].includes(cardStatus) || !cardExpiry) {
      throw makeErr(400, 'INVALID', 'Vui lòng chọn nhóm độc giả, trạng thái thẻ và ngày hết hạn thẻ.');
    }
    if (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
      throw makeErr(400, 'INVALID', 'Email không hợp lệ.');
    }
    if (s.readers.some((r) => r.readerCode === rc)) throw makeErr(409, 'DUP', 'Mã độc giả không hợp lệ hoặc đã tồn tại.');
    const r = { ...body, readerId: s.nextIds.reader++, readerCode: rc, fullName, email: email || null, readerGroup, cardStatus, cardExpiry };
    s.readers.push(r);
    pushAudit(s, u.accountId, 'CREATE_READER', 'READER', rc);
    saveState(s);
    return r;
  }
  if (p.startsWith('/api/readers/') && method === 'PUT') {
    const u = requireRoles(s, token, ['LIBRARIAN']);
    const id = +p.split('/').pop();
    const idx = s.readers.findIndex((r) => r.readerId === id);
    if (idx < 0) throw makeErr(404, 'NOT_FOUND', 'Không tìm thấy độc giả.');
    const cur = s.readers[idx];
    const fullName = body?.fullName !== undefined ? String(body.fullName).trim() : cur.fullName;
    const email = body?.email !== undefined ? String(body.email || '').trim() : (cur.email || '');
    const readerGroup = body?.readerGroup !== undefined ? body.readerGroup : cur.readerGroup;
    const cardStatus = body?.cardStatus !== undefined ? body.cardStatus : cur.cardStatus;
    const cardExpiry = body?.cardExpiry !== undefined ? String(body.cardExpiry || '').trim() : cur.cardExpiry;
    if (!fullName) throw makeErr(400, 'INVALID', 'Vui lòng nhập họ tên.');
    if (!['STUDENT', 'LECTURER'].includes(readerGroup) || !['ACTIVE', 'LOCKED', 'EXPIRED'].includes(cardStatus) || !cardExpiry) {
      throw makeErr(400, 'INVALID', 'Vui lòng chọn nhóm độc giả, trạng thái thẻ và ngày hết hạn thẻ.');
    }
    if (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
      throw makeErr(400, 'INVALID', 'Email không hợp lệ.');
    }
    s.readers[idx] = { ...cur, ...body, readerId: id, readerCode: cur.readerCode, fullName, email: email || null, readerGroup, cardStatus, cardExpiry };
    pushAudit(s, u.accountId, `UPDATE_READER:${s.readers[idx].cardStatus}`, 'READER', cur.readerCode);
    saveState(s);
    return s.readers[idx];
  }

  if (p === '/api/admin/accounts' && method === 'GET') {
    requireRoles(s, token, ['ADMIN']);
    return s.accounts;
  }
  if (p === '/api/admin/accounts' && method === 'POST') {
    const u = requireRoles(s, token, ['ADMIN']);
    const uname = String(body?.username || '').trim().toLowerCase();
    if (!/^[a-z0-9._]{3,50}$/.test(uname)) {
      throw makeErr(400, 'INVALID', 'Tên đăng nhập 3-50 ký tự, chỉ gồm chữ thường không dấu, số, dấu chấm, gạch dưới.');
    }
    if (s.accounts.some((a) => a.username === uname)) throw makeErr(409, 'DUP', 'Tên đăng nhập đã tồn tại.');
    if (body?.role === 'READER') {
      if (!body.readerId) throw makeErr(400, 'INVALID', 'Tài khoản độc giả phải gắn với một độc giả.');
      if (s.accounts.some((a) => a.readerId === +body.readerId)) {
        throw makeErr(409, 'DUP', 'Độc giả này đã có tài khoản.');
      }
    }
    if (!body?.password || body.password.length < 8) throw makeErr(400, 'WEAK_PW', 'Mật khẩu phải có ít nhất 8 ký tự.');
    const acc = { accountId: s.nextIds.account++, username: uname, role: body.role, readerId: body.role === 'READER' ? +body.readerId : null, displayName: body.displayName || uname, active: true };
    s.accounts.push(acc);
    s.passwords[uname] = body.password;
    pushAudit(s, u.accountId, `CREATE_ACCOUNT:${body.role}`, 'ACCOUNT', uname);
    saveState(s);
    return acc;
  }
  if (/^\/api\/admin\/accounts\/\d+\/role$/.test(p) && method === 'PUT') {
    const u = requireRoles(s, token, ['ADMIN']);
    const id = +p.split('/')[4];
    if (id === u.accountId) throw makeErr(409, 'SELF', 'Không thể tự đổi vai trò của chính mình.');
    const acc = s.accounts.find((a) => a.accountId === id);
    if (!acc) throw makeErr(404, 'NOT_FOUND', 'Không tìm thấy tài khoản.');
    if (body.role === 'READER' && !acc.readerId) {
      throw makeErr(400, 'INVALID', 'Tài khoản chưa gắn độc giả nên không thể đổi sang vai trò Độc giả.');
    }
    acc.role = body.role;
    dropSessions(s, id);
    pushAudit(s, u.accountId, `ASSIGN_ROLE:${body.role}`, 'ACCOUNT', acc.username);
    saveState(s);
    return acc;
  }
  if (/^\/api\/admin\/accounts\/\d+\/active$/.test(p) && method === 'PUT') {
    const u = requireRoles(s, token, ['ADMIN']);
    const id = +p.split('/')[4];
    if (id === u.accountId) throw makeErr(409, 'SELF', 'Không thể tự khóa tài khoản của chính mình.');
    const acc = s.accounts.find((a) => a.accountId === id);
    if (!acc) throw makeErr(404, 'NOT_FOUND', 'Không tìm thấy tài khoản.');
    acc.active = !!body.active;
    if (!acc.active) dropSessions(s, id);
    pushAudit(s, u.accountId, acc.active ? 'UNLOCK_ACCOUNT' : 'LOCK_ACCOUNT', 'ACCOUNT', acc.username);
    saveState(s);
    return acc;
  }
  if (/^\/api\/admin\/accounts\/\d+\/password$/.test(p) && method === 'PUT') {
    const u = requireRoles(s, token, ['ADMIN']);
    const id = +p.split('/')[4];
    if (!body?.password || body.password.length < 8) throw makeErr(400, 'WEAK_PW', 'Mật khẩu phải có ít nhất 8 ký tự.');
    const acc = s.accounts.find((a) => a.accountId === id);
    if (!acc) throw makeErr(404, 'NOT_FOUND', 'Không tìm thấy tài khoản.');
    s.passwords[acc.username] = body.password;
    dropSessions(s, id);
    pushAudit(s, u.accountId, 'RESET_PASSWORD', 'ACCOUNT', acc.username);
    saveState(s);
    return { ok: true };
  }

const IMPORT_META = {
  TITLES: {
    label: 'Đầu sách',
    requiredHeaders: ['titleId', 'isbn', 'title', 'authors', 'publisher', 'publishYear', 'docType'],
    nonEmptyFields: ['titleId', 'title', 'authors', 'docType'],
    keyField: 'titleId',
  },
  COPIES: {
    label: 'Bản sách',
    requiredHeaders: ['barcode', 'titleId', 'locationId', 'usageMode', 'status'],
    nonEmptyFields: ['barcode', 'titleId', 'locationId'],
    keyField: 'barcode',
  },
  READERS: {
    label: 'Độc giả',
    requiredHeaders: ['readerCode', 'fullName', 'email', 'readerGroup', 'cardStatus', 'cardExpiry'],
    nonEmptyFields: ['readerCode', 'fullName', 'readerGroup', 'cardExpiry'],
    keyField: 'readerCode',
  },
};

function parseCsvText(rawText) {
  const clean = String(rawText || '').replace(/^\uFEFF/, '').replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  const rows = [];
  let row = [];
  let field = '';
  let inQuotes = false;
  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    if (inQuotes) {
      if (ch === '"') {
        if (clean[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(field.trim());
      field = '';
    } else if (ch === '\n') {
      row.push(field.trim());
      field = '';
      if (row.some((c) => c !== '')) rows.push(row);
      row = [];
    } else {
      field += ch;
    }
  }
  row.push(field.trim());
  if (row.some((c) => c !== '')) rows.push(row);
  return rows;
}

function isValidIsoDate(val) {
  const m = String(val || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return false;
  const y = +m[1], mo = +m[2], d = +m[3];
  const dt = new Date(y, mo - 1, d);
  return dt.getFullYear() === y && dt.getMonth() === mo - 1 && dt.getDate() === d;
}

function validateImportPayload(s, dataset, fileName, csvText) {
  const meta = IMPORT_META[dataset];
  if (!meta) throw makeErr(400, 'INVALID_DATASET', 'Loại dữ liệu nhập không hợp lệ.');

  const checks = [
    { id: 1, name: 'Cấu trúc tệp và cột bắt buộc', passed: true, failCount: 0, detail: 'Đủ cột tiêu đề và số lượng cột khớp nhau.' },
    { id: 2, name: 'Trường bắt buộc không trống', passed: true, failCount: 0, detail: 'Không có ô bắt buộc nào bị bỏ trống.' },
    { id: 3, name: 'Kiểu dữ liệu và miền giá trị', passed: true, failCount: 0, detail: 'Năm xuất bản, email, ngày hạn và mã phân loại hợp lệ.' },
    { id: 4, name: 'Không trùng mã trong tệp nhập', passed: true, failCount: 0, detail: 'Các mã khóa chính trong tệp đều duy nhất.' },
    { id: 5, name: 'Toàn vẹn tham chiếu và nghiệp vụ', passed: true, failCount: 0, detail: 'Định dạng mã và khóa ngoại (đầu sách, vị trí) đều hợp lệ.' },
    { id: 6, name: 'Đối chiếu trùng với dữ liệu hiện có', passed: true, failCount: 0, detail: 'Chưa tồn tại mã nào bị trùng trong cơ sở dữ liệu.' },
  ];

  const markFail = (rowObj, checkId, message) => {
    rowObj.ok = false;
    rowObj.errors.push({ checkId, message });
    const chk = checks[checkId - 1];
    chk.passed = false;
    chk.failCount += 1;
  };

  const parsed = parseCsvText(csvText);
  if (parsed.length < 2) {
    checks[0].passed = false;
    checks[0].failCount = 1;
    checks[0].detail = parsed.length === 0 ? 'Tệp CSV đang rỗng.' : 'Tệp chỉ có dòng tiêu đề, chưa có dòng dữ liệu nào.';
    return { dataset, fileName: fileName || 'du-lieu.csv', totalRows: 0, validCount: 0, errorCount: 0, checks, rows: [] };
  }

  const headers = parsed[0];
  const missingHeaders = meta.requiredHeaders.filter((h) => !headers.includes(h));
  if (missingHeaders.length > 0) {
    checks[0].passed = false;
    checks[0].failCount = missingHeaders.length;
    checks[0].detail = `Thiếu cột bắt buộc: ${missingHeaders.join(', ')}.`;
    return { dataset, fileName: fileName || 'du-lieu.csv', totalRows: 0, validCount: 0, errorCount: 0, checks, rows: [] };
  }

  const seenInFile = new Map();
  const rows = parsed.slice(1).map((cols, idx) => {
    const lineNumber = idx + 2;
    const raw = {};
    headers.forEach((h, i) => { raw[h] = cols[i] ?? ''; });
    const rowObj = { lineNumber, raw, normalized: {}, ok: true, errors: [] };

    if (cols.length !== headers.length) {
      markFail(rowObj, 1, `Số cột (${cols.length}) không khớp dòng tiêu đề (${headers.length}).`);
    }

    // Check 2: required non-empty fields
    for (const f of meta.nonEmptyFields) {
      if (!String(raw[f] || '').trim()) {
        markFail(rowObj, 2, `Thiếu giá trị ở cột bắt buộc "${f}".`);
      }
    }

    if (dataset === 'TITLES') {
      const titleId = String(raw.titleId || '').trim().toUpperCase();
      const docType = String(raw.docType || '').trim().toUpperCase();
      const publishYear = raw.publishYear !== '' ? Number(raw.publishYear) : null;
      const activeRaw = String(raw.active ?? '').trim().toLowerCase();
      const active = activeRaw === '' ? true : activeRaw === 'true';

      if (docType && !['TEXTBOOK', 'REFERENCE'].includes(docType)) {
        markFail(rowObj, 3, `Loại tài liệu "${raw.docType}" không hợp lệ (chỉ nhận TEXTBOOK hoặc REFERENCE).`);
      }
      if (raw.publishYear !== '' && (!Number.isInteger(publishYear) || publishYear < 1900 || publishYear > 2100)) {
        markFail(rowObj, 3, `Năm xuất bản "${raw.publishYear}" phải là số nguyên từ 1900 đến 2100.`);
      }
      if (activeRaw !== '' && activeRaw !== 'true' && activeRaw !== 'false') {
        markFail(rowObj, 3, `Cột active "${raw.active}" chỉ nhận true hoặc false.`);
      }
      if (titleId) {
        if (seenInFile.has(titleId)) {
          markFail(rowObj, 4, `Trùng mã đầu sách ${titleId} với dòng ${seenInFile.get(titleId)}.`);
        } else {
          seenInFile.set(titleId, lineNumber);
        }
        if (!/^[A-Z0-9_-]{2,20}$/.test(titleId)) {
          markFail(rowObj, 5, `Mã đầu sách "${titleId}" chỉ gồm chữ in hoa, số, "-" hoặc "_" (2-20 ký tự).`);
        }
        if (s.titles.some((t) => t.titleId === titleId)) {
          markFail(rowObj, 6, `Mã đầu sách ${titleId} đã tồn tại trong danh mục.`);
        }
      }
      rowObj.normalized = {
        titleId,
        isbn: String(raw.isbn || '').trim(),
        title: String(raw.title || '').trim(),
        authors: String(raw.authors || '').trim(),
        publisher: String(raw.publisher || '').trim() || 'NXB Đại học',
        publishYear: Number.isInteger(publishYear) ? publishYear : null,
        docType,
        active,
      };
    } else if (dataset === 'COPIES') {
      const barcode = String(raw.barcode || '').trim().toUpperCase();
      const titleId = String(raw.titleId || '').trim().toUpperCase();
      const locationId = String(raw.locationId || '').trim().toUpperCase();
      const usageMode = String(raw.usageMode || 'BORROWABLE').trim().toUpperCase();
      const status = String(raw.status || 'AVAILABLE').trim().toUpperCase();

      if (!['BORROWABLE', 'READ_ONLY'].includes(usageMode)) {
        markFail(rowObj, 3, `Chế độ "${raw.usageMode}" không hợp lệ (chỉ nhận BORROWABLE hoặc READ_ONLY).`);
      }
      if (!['AVAILABLE', 'DAMAGED', 'LOST'].includes(status)) {
        markFail(rowObj, 3, `Trạng thái "${raw.status}" không hợp lệ khi nhập kho (chỉ nhận AVAILABLE, DAMAGED hoặc LOST).`);
      }
      if (barcode) {
        if (seenInFile.has(barcode)) {
          markFail(rowObj, 4, `Trùng mã bản sách ${barcode} với dòng ${seenInFile.get(barcode)}.`);
        } else {
          seenInFile.set(barcode, lineNumber);
        }
        if (!/^[A-Z0-9_-]{3,30}$/.test(barcode)) {
          markFail(rowObj, 5, `Mã bản sách "${barcode}" chỉ gồm chữ in hoa, số, "-" hoặc "_" (3-30 ký tự).`);
        }
        if (s.copies.some((c) => c.barcode === barcode)) {
          markFail(rowObj, 6, `Mã bản sách ${barcode} đã tồn tại trong kho.`);
        }
      }
      if (titleId && !s.titles.some((t) => t.titleId === titleId)) {
        markFail(rowObj, 5, `Không tìm thấy đầu sách tham chiếu "${titleId}".`);
      }
      if (locationId && !s.locations.some((l) => l.locationId === locationId)) {
        markFail(rowObj, 5, `Không tìm thấy vị trí lưu trữ "${locationId}".`);
      }
      rowObj.normalized = { barcode, titleId, locationId, usageMode, status };
    } else if (dataset === 'READERS') {
      const readerCode = String(raw.readerCode || '').trim().toUpperCase();
      const email = String(raw.email || '').trim();
      const readerGroup = String(raw.readerGroup || '').trim().toUpperCase();
      const cardStatus = String(raw.cardStatus || 'ACTIVE').trim().toUpperCase();
      const cardExpiry = String(raw.cardExpiry || '').trim();

      if (readerGroup && !['STUDENT', 'LECTURER'].includes(readerGroup)) {
        markFail(rowObj, 3, `Nhóm độc giả "${raw.readerGroup}" không hợp lệ (chỉ nhận STUDENT hoặc LECTURER).`);
      }
      if (!['ACTIVE', 'LOCKED'].includes(cardStatus)) {
        markFail(rowObj, 3, `Trạng thái thẻ "${raw.cardStatus}" không hợp lệ (chỉ nhận ACTIVE hoặc LOCKED).`);
      }
      if (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
        markFail(rowObj, 3, `Email "${email}" không đúng định dạng.`);
      }
      if (cardExpiry && !/^\d{4}-\d{2}-\d{2}$/.test(cardExpiry)) {
        markFail(rowObj, 3, `Ngày hết hạn "${cardExpiry}" phải theo định dạng YYYY-MM-DD.`);
      } else if (cardExpiry && !isValidIsoDate(cardExpiry)) {
        markFail(rowObj, 5, `Ngày hết hạn "${cardExpiry}" không phải ngày hợp lệ trên lịch.`);
      }
      if (readerCode) {
        if (seenInFile.has(readerCode)) {
          markFail(rowObj, 4, `Trùng mã độc giả ${readerCode} với dòng ${seenInFile.get(readerCode)}.`);
        } else {
          seenInFile.set(readerCode, lineNumber);
        }
        if (!/^[A-Z0-9_-]{3,20}$/.test(readerCode)) {
          markFail(rowObj, 5, `Mã độc giả "${readerCode}" chỉ gồm chữ in hoa, số, "-" hoặc "_" (3-20 ký tự).`);
        }
        if (s.readers.some((r) => r.readerCode === readerCode)) {
          markFail(rowObj, 6, `Mã độc giả ${readerCode} đã tồn tại trong hệ thống.`);
        }
      }
      rowObj.normalized = {
        readerCode,
        fullName: String(raw.fullName || '').trim(),
        email,
        readerGroup,
        cardStatus,
        cardExpiry,
      };
    }

    return rowObj;
  });

  checks.forEach((chk) => {
    if (!chk.passed) {
      chk.detail = `Phát hiện ${chk.failCount} vấn đề cần rà soát.`;
    }
  });

  const validCount = rows.filter((r) => r.ok).length;
  const errorCount = rows.length - validCount;
  return {
    dataset,
    fileName: fileName || 'du-lieu.csv',
    totalRows: rows.length,
    validCount,
    errorCount,
    checks,
    rows,
  };
}

  if (p === '/api/admin/import/logs' && method === 'GET') {
    requireRoles(s, token, ['ADMIN']);
    return s.importLogs || [];
  }
  if (p === '/api/admin/import/validate' && method === 'POST') {
    requireRoles(s, token, ['ADMIN']);
    return validateImportPayload(s, body?.dataset, body?.fileName, body?.csvText);
  }
  if (p === '/api/admin/import/commit' && method === 'POST') {
    const u = requireRoles(s, token, ['ADMIN']);
    const res = validateImportPayload(s, body?.dataset, body?.fileName, body?.csvText);
    if (!res.checks[0].passed || res.totalRows === 0) {
      throw makeErr(400, 'INVALID', res.checks[0].detail || 'Cấu trúc tệp CSV chưa hợp lệ.');
    }
    if (!body?.skipInvalid && res.errorCount > 0) {
      throw makeErr(409, 'VALIDATION_FAILED', `Tệp có ${res.errorCount} dòng chưa đạt kiểm tra. Vui lòng sửa tệp hoặc chọn chế độ bỏ qua dòng lỗi.`);
    }
    const validRows = res.rows.filter((r) => r.ok);
    if (!validRows.length) {
      throw makeErr(400, 'NO_VALID_ROWS', 'Không có dòng dữ liệu hợp lệ nào để nạp.');
    }
    if (!s.importLogs) s.importLogs = [];
    if (!s.nextIds.importLog) s.nextIds.importLog = 1;

    if (res.dataset === 'TITLES') {
      validRows.forEach((r) => s.titles.push({ ...r.normalized }));
    } else if (res.dataset === 'COPIES') {
      validRows.forEach((r) => s.copies.push({ copyId: s.nextIds.copy++, ...r.normalized }));
    } else if (res.dataset === 'READERS') {
      validRows.forEach((r) => s.readers.push({ readerId: s.nextIds.reader++, ...r.normalized }));
    }

    const log = {
      importId: s.nextIds.importLog++,
      occurredAt: new Date().toISOString(),
      dataset: res.dataset,
      fileName: res.fileName,
      totalRows: res.totalRows,
      importedCount: validRows.length,
      skippedCount: res.errorCount,
      performedBy: u.username,
      performedByName: u.displayName,
    };
    s.importLogs.unshift(log);
    pushAudit(s, u.accountId, `IMPORT_DATA:${res.dataset}`, 'IMPORT', `${res.fileName} (${validRows.length} dòng)`);
    saveState(s);
    const label = IMPORT_META[res.dataset].label.toLowerCase();
    return {
      importedCount: validRows.length,
      skippedCount: res.errorCount,
      log,
      message: `Đã nạp thành công ${validRows.length} dòng vào danh mục ${label}${res.errorCount ? ` (bỏ qua ${res.errorCount} dòng lỗi)` : ''}.`,
    };
  }

  // ----- Tro ly AI (du phong cuc bo tren du lieu mo phong) -----
  if (p === '/api/assistant/status' && method === 'GET') {
    return {
      geminiConfigured: false,
      provider: 'Trợ lý cục bộ',
      model: 'local-rag-v1',
      samplePrompts: [
        'Gợi ý sách về kiến trúc phần mềm còn bản mượn được',
        'Sinh viên được mượn tối đa bao nhiêu giáo trình và gia hạn mấy lần?',
        'Tìm sách cơ sở dữ liệu hoặc SQL tại thư viện',
        'Tài khoản của tôi đang mượn sách nào và có phiếu đặt nào không?',
      ],
    };
  }

  if (p === '/api/assistant/chat' && method === 'POST') {
    const start = Date.now();
    const qText = String(body?.question || '').trim();
    if (!qText) throw makeErr(400, 'BAD_REQUEST', 'Vui lòng nhập câu hỏi cho Trợ lý AI.');
    if (qText.length > 600) throw makeErr(400, 'BAD_REQUEST', 'Câu hỏi tối đa 600 ký tự.');
    const qNorm = norm(qText);
    const activeTitles = s.titles.filter((t) => t.active).map((t) => {
      const cs = s.copies.filter((c) => c.titleId === t.titleId);
      const borrowable = cs.filter((c) => c.usageMode === 'BORROWABLE' && c.status !== 'DAMAGED' && c.status !== 'LOST');
      const avail = borrowable.filter((c) => c.status === 'AVAILABLE');
      const locs = [...new Set(cs.map((c) => c.locationId))]
        .map((id) => s.locations.find((l) => l.locationId === id)).filter(Boolean)
        .map((l) => `${l.branch} - ${l.room} - giá ${l.shelfCode}`);
      return {
        titleId: t.titleId,
        title: t.title,
        authors: t.authors,
        docType: t.docType,
        docTypeLabel: t.docType === 'TEXTBOOK' ? 'Giáo trình' : 'Tham khảo',
        availableCount: avail.length,
        borrowableCount: borrowable.length,
        readOnlyOnly: cs.length > 0 && cs.every((c) => c.usageMode === 'READ_ONLY'),
        locations: locs,
      };
    });

    const isPolicy = ['quy dinh', 'han muc', 'bao nhieu', 'gia han', 'giu sach', 'qua han', 'so ngay', 'the'].some((k) => qNorm.includes(k));
    const isAccount = ['dang muon', 'phieu dat', 'sach cua toi', 'han tra', 'tai khoan'].some((k) => qNorm.includes(k));
    const parts = [];
    let recs = [];

    if (isAccount) {
      const acc = token ? s.accounts.find((a) => a.accountId === sessionAccountId(s.sessions[token])) : null;
      if (!acc || !acc.readerId) {
        parts.push('Bạn cần đăng nhập bằng tài khoản độc giả để xem sách đang mượn và phiếu đặt giữ chỗ cá nhân.');
      } else {
        const myLoans = s.loans.filter((l) => l.readerId === acc.readerId && l.status !== 'RETURNED').map((l) => formatLoan(s, l));
        const myRes = s.reservations.filter((r) => r.readerId === acc.readerId && r.status === 'RESERVED').map((r) => formatReservation(s, r));
        parts.push(`Tài khoản ${acc.displayName} hiện đang mượn ${myLoans.length} bản sách và giữ chỗ ${myRes.length} phiếu đặt.`);
      }
    }

    if (isPolicy) {
      const latest = {};
      for (const pol of s.policies) {
        const key = `${pol.readerGroup}:${pol.docType}`;
        if (!latest[key] || pol.version > latest[key].version) latest[key] = pol;
      }
      const lines = Object.values(latest).map((pol) => {
        const g = pol.readerGroup === 'LECTURER' ? 'Giảng viên' : 'Sinh viên';
        const dt = pol.docType === 'TEXTBOOK' ? 'Giáo trình' : 'Sách tham khảo';
        return `- ${g} - ${dt}: tối đa ${pol.maxItems} cuốn, hạn mượn ${pol.loanDays} ngày, gia hạn ${pol.maxRenewals} lần (${pol.renewDays} ngày/lần), giữ đặt ${pol.holdHours} giờ.`;
      });
      parts.push(`Quy định mượn trả đang hiệu lực:\n${lines.join('\n')}`);
    }

    const tokens = qNorm.split(/\s+/).filter((w) => w.length >= 2 && !['goi', 'sach', 'tim', 'con', 'ban', 'muon', 'duoc', 'cua', 'toi', 'voi', 'cho', 'nao', 'la', 'va'].includes(w));
    recs = activeTitles
      .map((t) => {
        const hay = norm(`${t.titleId} ${t.title} ${t.authors} ${t.docTypeLabel}`);
        const score = tokens.reduce((acc, tk) => acc + (hay.includes(tk) ? 2 : 0), 0);
        return { ...t, score };
      })
      .filter((t) => t.score > 0)
      .sort((a, b) => b.score - a.score || b.availableCount - a.availableCount)
      .slice(0, 4)
      .map(({ score, docType, ...rest }) => ({
        ...rest,
        reason: rest.readOnlyOnly
          ? 'Tài liệu phù hợp (chỉ đọc tại chỗ).'
          : rest.availableCount > 0 ? `Phù hợp câu hỏi, còn ${rest.availableCount} bản sẵn sàng.` : 'Phù hợp câu hỏi (hiện tạm hết bản).',
      }));

    if (recs.length && !parts.length) {
      parts.push(`Tìm thấy ${recs.length} đầu sách phù hợp trong dữ liệu mô phỏng:\n${recs.map((b) => `- ${b.title} (${b.titleId}).`).join('\n')}`);
    } else if (!parts.length) {
      parts.push('Chưa tìm thấy đầu sách khớp trực tiếp. Bạn có thể hỏi theo chủ đề (kiến trúc phần mềm, cơ sở dữ liệu, mạng) hoặc hỏi quy định mượn trả.');
    }

    return {
      answer: parts.join('\n\n'),
      recommendations: recs,
      provider: 'Trợ lý cục bộ',
      model: 'local-rag-v1',
      fallback: true,
      notice: 'Đang chạy chế độ mô phỏng cục bộ (chưa kết nối máy chủ backend/Gemini).',
      latencyMs: Math.max(1, Date.now() - start),
    };
  }

  if (p === '/api/assistant/suggest-title' && method === 'POST') {
    requireRoles(s, token, ['LIBRARIAN', 'MANAGER', 'ADMIN']);
    const title = String(body?.title || '').trim();
    if (!title) throw makeErr(400, 'BAD_REQUEST', 'Vui lòng nhập tên đầu sách trước khi gợi ý bằng AI.');
    const tNorm = norm(title);
    const isTextbook = ['giao trinh', 'bai giang', 'nhap mon', 'kien truc', 'co so'].some((k) => tNorm.includes(k));
    const docType = isTextbook ? 'TEXTBOOK' : 'REFERENCE';
    const loc = s.locations.find((l) => (docType === 'TEXTBOOK' ? l.shelfCode.startsWith('GT') : l.shelfCode.startsWith('TK'))) || s.locations[0];
    return {
      docType,
      summary: `Tài liệu ${docType === 'TEXTBOOK' ? 'giáo trình' : 'tham khảo'} "${title}" phục vụ học tập và tra cứu chuyên ngành.`,
      keywords: tNorm.split(/\s+/).filter((w) => w.length >= 3).slice(0, 5),
      shelfHint: loc ? `${loc.locationId} - ${loc.room}, giá ${loc.shelfCode}` : '',
      provider: 'Trợ lý cục bộ',
      model: 'local-rag-v1',
      fallback: true,
      notice: 'Đang chạy chế độ mô phỏng cục bộ (chưa kết nối máy chủ backend/Gemini).',
    };
  }

  throw makeErr(404, 'NOT_FOUND', `Chưa hỗ trợ đường dẫn ${method} ${p}`);
}
