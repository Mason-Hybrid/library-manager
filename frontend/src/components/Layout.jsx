import { useRef, useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, Search, BookMarked, ClipboardList, RotateCcw, Library, Users, ShieldCheck, Settings2, History,
  LogOut, LogIn, Menu, X, Lock, ScrollText, RefreshCw, Clock3, Upload, Sparkles,
} from './icons';
import { ROLE_LABEL, useAuth } from './AuthContext';
import { Empty, useFocusTrap } from './ui';

export const NAV = [
  { to: '/tong-quan', label: 'Tổng quan', icon: LayoutDashboard, roles: ['LIBRARIAN', 'MANAGER'], group: 'Chung' },
  { to: '/', label: 'Tra cứu', icon: Search, roles: null, group: 'Chung' },
  { to: '/tro-ly-ai', label: 'Trợ lý AI', icon: Sparkles, roles: null, group: 'Chung' },
  { to: '/sach-cua-toi', label: 'Sách của tôi', icon: BookMarked, roles: ['READER'], group: 'Chung' },
  { to: '/noi-quy', label: 'Quy định', icon: ScrollText, roles: ['READER'], group: 'Chung' },
  { to: '/lap-phieu', label: 'Lập phiếu mượn', icon: ClipboardList, roles: ['LIBRARIAN'], group: 'Lưu hành' },
  { to: '/tra-sach', label: 'Trả và gia hạn', icon: RotateCcw, roles: ['LIBRARIAN'], group: 'Lưu hành' },
  { to: '/quan-ly-sach', label: 'Sách và bản sách', icon: Library, roles: ['LIBRARIAN'], group: 'Danh mục' },
  { to: '/doc-gia', label: 'Độc giả', icon: Users, roles: ['LIBRARIAN'], group: 'Danh mục' },
  { to: '/quy-dinh', label: 'Quy định mượn trả', icon: Settings2, roles: ['MANAGER'], group: 'Quản lý' },
  { to: '/lich-su', label: 'Lịch sử và đối soát', icon: History, roles: ['LIBRARIAN', 'MANAGER'], group: 'Quản lý' },
  { to: '/tai-khoan', label: 'Tài khoản', icon: ShieldCheck, roles: ['ADMIN'], group: 'Quản trị' },
  { to: '/nhap-du-lieu', label: 'Nhập dữ liệu cũ', icon: Upload, roles: ['ADMIN'], group: 'Quản trị' },
];

const initials = (s = '') => s.split(' ').filter(Boolean).slice(-2).map((w) => w[0]).join('').toUpperCase();

function BrandCrest({ className = 'h-10 w-10' }) {
  return (
    <img
      src="/assets/logo/library-seal.svg"
      alt="Biểu trưng Thư viện Đại học"
      className={`${className} flex-none rounded-[4px] ring-1 ring-white/15`}
    />
  );
}

function MobileDrawer({ open, onClose, children }) {
  const drawerRef = useRef(null);
  useFocusTrap(open, drawerRef, onClose);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-40 lg:hidden">
      <div className="fixed inset-0 bg-[#0D0F11]/60" onClick={onClose} />
      <aside
        ref={drawerRef}
        role="dialog"
        aria-modal="true"
        aria-label="Menu điều hướng"
        tabIndex={-1}
        className="fixed inset-y-0 left-0 w-72 shadow-modal focus:outline-none"
      >
        {children}
      </aside>
    </div>
  );
}

const ROLE_HOME = { READER: '/', LIBRARIAN: '/tong-quan', MANAGER: '/tong-quan', ADMIN: '/tai-khoan' };
const DEMO_GROUPS = [
  {
    label: 'Chế độ khách',
    items: [['', 'Khách (chưa đăng nhập)']],
  },
  {
    label: 'Độc giả (6 kịch bản)',
    items: [
      ['sv001', 'sv001 - Đang giữ 1 phiếu đặt'],
      ['sv002', 'sv002 - Thẻ bị khóa, có sách quá hạn'],
      ['sv003', 'sv003 - Có 2 sách quá hạn'],
      ['sv004', 'sv004 - Đủ hạn mức tham khảo'],
      ['sv005', 'sv005 - Độc giả mới'],
      ['gv001', 'gv001 - Tài khoản giảng viên'],
    ],
  },
  {
    label: 'Nhân sự thư viện',
    items: [
      ['thuthu01', 'thuthu01 - Nhân viên quầy'],
      ['quanly01', 'quanly01 - Quản lý thư viện'],
      ['quantri01', 'quantri01 - Quản trị hệ thống'],
    ],
  },
];

function DemoBar() {
  const { user, demoMode, quickSwitch, resetDemo, simulateExpireHolds } = useAuth();
  const nav = useNavigate();
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');

  if (!demoMode) return null;

  const currentVal = user?.username || '';
  const flash = (text) => {
    setNotice(text);
    setTimeout(() => setNotice((prev) => (prev === text ? '' : prev)), 2800);
  };

  const onSwitch = async (uname) => {
    if (busy || uname === currentVal) return;
    setBusy(true);
    try {
      const nextUser = await quickSwitch(uname);
      nav(nextUser ? ROLE_HOME[nextUser.role] : '/');
    } finally {
      setBusy(false);
    }
  };

  const onExpire = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const res = await simulateExpireHolds();
      flash(res.count > 0 ? `Đã hủy ${res.codes.join(', ')}` : 'Không có phiếu chờ');
    } finally {
      setBusy(false);
    }
  };

  const onReset = async () => {
    if (busy) return;
    setBusy(true);
    try {
      await resetDemo();
      flash('Đã khôi phục dữ liệu');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="border-b border-ink/15 bg-subtle text-ink" role="region" aria-label="Thanh điều khiển chế độ mô phỏng">
      <div className="mx-auto flex min-h-[38px] w-full max-w-[1440px] flex-nowrap items-center justify-between gap-2 px-3 py-1 text-[12px] sm:px-6 sm:py-1.5">
        <div className="flex items-center gap-2 font-medium text-ink-secondary whitespace-nowrap">
          <span className="h-2 w-2 flex-none rounded-[1px] bg-brass" aria-hidden="true" />
          <span className="hidden sm:inline">Mô phỏng cục bộ</span>
          {notice && (
            <span role="status" className="hidden sm:inline-block ml-1 rounded-[2px] border border-ok-border bg-ok-bg px-2 py-0.5 text-[11.5px] font-semibold text-ok">
              {notice}
            </span>
          )}
        </div>

        <div className="flex min-w-0 flex-1 sm:flex-none items-center justify-end gap-1.5 sm:gap-2">
          <label htmlFor="demo-role-select" className="sr-only">Đổi nhanh vai trò</label>
          <select
            id="demo-role-select"
            disabled={busy}
            value={currentVal}
            onChange={(e) => onSwitch(e.target.value)}
            className="h-7 min-w-0 flex-1 sm:flex-none max-w-[240px] rounded-[2px] border border-ink/25 bg-surface px-2 text-[12px] font-medium text-ink"
          >
            {DEMO_GROUPS.map((g) => (
              <optgroup key={g.label} label={g.label}>
                {g.items.map(([uname, label]) => (
                  <option key={uname || 'guest'} value={uname}>{label}</option>
                ))}
              </optgroup>
            ))}
          </select>

          <button
            type="button"
            disabled={busy}
            onClick={onExpire}
            aria-label="Quét hết hạn 24h"
            title="Giả lập Bộ lập lịch 15 phút hủy các phiếu đặt đã quá hạn giữ 24 giờ (TC-08)"
            className="inline-flex h-7 flex-none items-center justify-center gap-1.5 rounded-[2px] border border-ink/25 bg-surface px-2 sm:px-2.5 text-[11.5px] font-semibold text-ink hover:border-ink hover:bg-canvas transition cursor-pointer disabled:opacity-60 whitespace-nowrap"
          >
            <Clock3 className="h-3.5 w-3.5 sm:h-3 sm:w-3" />
            <span className="hidden sm:inline">Quét hết hạn 24h</span>
          </button>

          <button
            type="button"
            disabled={busy}
            onClick={onReset}
            aria-label="Khôi phục dữ liệu"
            title="Khôi phục dữ liệu mẫu ban đầu"
            className="inline-flex h-7 flex-none items-center justify-center gap-1.5 rounded-[2px] border border-ink/25 bg-surface px-2 sm:px-2.5 text-[11.5px] font-semibold text-ink hover:border-ink hover:bg-canvas transition cursor-pointer disabled:opacity-60 whitespace-nowrap"
          >
            <RefreshCw className="h-3.5 w-3.5 sm:h-3 sm:w-3" />
            <span className="hidden sm:inline">Khôi phục dữ liệu</span>
          </button>
        </div>
      </div>
      {notice && (
        <div role="status" className="sm:hidden border-t border-ok-border bg-ok-bg px-3 py-1 text-center text-[11.5px] font-semibold text-ok">
          {notice}
        </div>
      )}
    </div>
  );
}

export default function Layout() {
  const { user, logout, demoEpoch } = useAuth();
  const nav = useNavigate();
  const [open, setOpen] = useState(false);

  const isStaff = user && ['LIBRARIAN', 'MANAGER', 'ADMIN'].includes(user.role);
  const items = NAV.filter((n) => !n.roles || (user && n.roles.includes(user.role)));
  const groups = [...new Set(items.map((n) => n.group))];

  const publicLinks = [
    { to: '/', label: 'Tra cứu', icon: Search },
    { to: '/tro-ly-ai', label: 'Trợ lý AI', icon: Sparkles },
    ...(user?.role === 'READER' ? [{ to: '/sach-cua-toi', label: 'Sách của tôi', icon: BookMarked }] : []),
    { to: '/noi-quy', label: 'Quy định mượn trả', icon: ScrollText },
  ];

  const handleLogout = async () => {
    await logout();
    setOpen(false);
    nav('/');
  };

  if (!isStaff) {
    return (
      <div className="min-h-screen bg-canvas flex flex-col">
        <DemoBar />
        <a
          href="#main-content"
          className="fixed left-4 top-4 z-50 -translate-y-24 focus:translate-y-0 transition-transform btn-pri"
        >
          Chuyển tới nội dung chính
        </a>

        <header className="sticky top-0 z-30 border-b border-white/15 bg-sidebar text-[#F2F2EE]">
          <div className="mx-auto flex h-16 w-full max-w-[1260px] items-center justify-between gap-2 sm:gap-4 px-3 sm:px-8">
            <div className="flex items-center gap-2 sm:gap-3 min-w-0">
              <button
                type="button"
                className="inline-flex h-11 w-11 flex-none items-center justify-center rounded-[3px] text-[#E5E7EB] hover:bg-sidebar-hover md:hidden cursor-pointer"
                aria-label="Mở menu"
                aria-expanded={open}
                onClick={() => setOpen(true)}
              >
                <Menu className="h-5 w-5" />
              </button>
              <Link to="/" className="flex items-center gap-2 sm:gap-3 min-w-0">
                <BrandCrest className="h-8 w-8 sm:h-9 sm:w-9 flex-none" />
                <div className="min-w-0">
                  <div className="font-display text-[16px] sm:text-[19px] font-semibold leading-none text-[#F2F2EE] whitespace-nowrap">Thư viện Đại học</div>
                  <div className="mt-1 hidden sm:block font-sans text-[11.5px] font-medium text-[#C8CCD0]">Tra cứu và lưu hành</div>
                </div>
              </Link>
            </div>

            <nav aria-label="Điều hướng chính" className="hidden md:flex items-center gap-1">
              {publicLinks.map((n) => (
                <NavLink
                  key={n.to}
                  to={n.to}
                  end={n.to === '/'}
                  className={({ isActive }) =>
                    `inline-flex items-center gap-2 rounded-[3px] px-3.5 py-2 text-[13.5px] font-medium transition ${
                      isActive ? 'bg-brand text-white' : 'text-[#D8DCE0] hover:bg-sidebar-hover hover:text-white'
                    }`
                  }
                >
                  <n.icon className="h-4 w-4" strokeWidth={1.75} />
                  <span>{n.label}</span>
                </NavLink>
              ))}
            </nav>

            <div className="flex items-center gap-2 flex-none">
              {user ? (
                <>
                  <Link
                    to="/sach-cua-toi"
                    className="hidden sm:flex items-center gap-2.5 rounded-[3px] px-2.5 py-1.5 hover:bg-sidebar-hover transition"
                  >
                    <span className="flex h-8 w-8 items-center justify-center rounded-[3px] bg-brand font-display text-[13px] font-semibold text-white">
                      {initials(user.displayName)}
                    </span>
                    <span className="hidden lg:block text-left leading-tight">
                      <span className="block text-[13px] font-semibold text-[#F2F2EE] max-w-[140px] truncate">{user.displayName}</span>
                      <span className="block font-sans text-[11.5px] text-[#C8CCD0]">{ROLE_LABEL[user.role]}</span>
                    </span>
                  </Link>
                  <button
                    type="button"
                    title="Đăng xuất"
                    aria-label="Đăng xuất"
                    onClick={handleLogout}
                    className="inline-flex h-10 w-10 items-center justify-center rounded-[3px] text-[#D8DCE0] hover:bg-sidebar-hover hover:text-white transition cursor-pointer"
                  >
                    <LogOut className="h-4 w-4" />
                  </button>
                </>
              ) : (
                <Link
                  to="/dang-nhap"
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-[3px] bg-[#F2F2EE] px-2.5 sm:px-4 text-[12.5px] sm:text-[13.5px] font-semibold text-ink hover:bg-white transition whitespace-nowrap"
                >
                  <LogIn className="h-4 w-4 flex-none" />
                  <span>Đăng nhập</span>
                </Link>
              )}
            </div>
          </div>
        </header>

        <MobileDrawer open={open} onClose={() => setOpen(false)}>
          <div className="flex h-full flex-col bg-sidebar text-[#F2F2EE]">
            <div className="flex items-center justify-between gap-2 px-5 py-5 border-b border-white/15">
              <Link to="/" className="flex items-center gap-3 min-w-0" onClick={() => setOpen(false)}>
                <BrandCrest className="h-9 w-9 flex-none" />
                <div className="min-w-0">
                  <div className="font-display text-[18px] font-semibold leading-none truncate">Thư viện Đại học</div>
                  <div className="mt-1 font-sans text-[11.5px] font-medium text-[#C8CCD0]">Tra cứu và lưu hành</div>
                </div>
              </Link>
              <button
                type="button"
                aria-label="Đóng menu"
                onClick={() => setOpen(false)}
                className="inline-flex h-10 w-10 items-center justify-center rounded-[3px] text-[#C8CCD0] hover:bg-white/10 hover:text-white cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav aria-label="Điều hướng di động" className="flex-1 space-y-1 p-3">
              {publicLinks.map((n) => (
                <NavLink
                  key={n.to}
                  to={n.to}
                  end={n.to === '/'}
                  onClick={() => setOpen(false)}
                  className={({ isActive }) =>
                    `flex min-h-[44px] items-center gap-3 rounded-[3px] px-3 py-2 text-[14px] font-medium transition ${
                      isActive ? 'bg-brand text-white' : 'text-[#D8DCE0] hover:bg-sidebar-hover hover:text-white'
                    }`
                  }
                >
                  <n.icon className="h-[18px] w-[18px]" strokeWidth={1.75} />
                  <span>{n.label}</span>
                </NavLink>
              ))}
            </nav>
            <div className="border-t border-white/15 p-4">
              {user ? (
                <div className="space-y-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-[3px] bg-brand font-display text-[14px] font-semibold text-white">
                      {initials(user.displayName)}
                    </div>
                    <div className="min-w-0">
                      <div className="truncate text-[13px] font-semibold text-[#F2F2EE]">{user.displayName}</div>
                      <div className="font-sans text-[11.5px] text-[#C8CCD0]">{ROLE_LABEL[user.role]}</div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-[3px] border border-white/25 text-[13.5px] font-semibold text-[#F2F2EE] hover:bg-white/10 cursor-pointer"
                  >
                    <LogOut className="h-4 w-4" />
                    Đăng xuất
                  </button>
                </div>
              ) : (
                <Link
                  to="/dang-nhap"
                  onClick={() => setOpen(false)}
                  className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-[3px] bg-[#F2F2EE] text-[14px] font-semibold text-ink hover:bg-white"
                >
                  <LogIn className="h-4 w-4" />
                  Đăng nhập
                </Link>
              )}
            </div>
          </div>
        </MobileDrawer>

        <main id="main-content" tabIndex={-1} className="mx-auto w-full min-w-0 max-w-[1260px] flex-1 px-4 py-6 sm:px-8 sm:py-8 focus:outline-none">
          <Outlet key={demoEpoch} />
        </main>

        <footer className="border-t border-ink/15 bg-surface/85">
          <div className="mx-auto flex w-full max-w-[1260px] flex-wrap items-center justify-between gap-3 px-4 py-5 text-[12.5px] text-ink-secondary sm:px-8">
            <div>
              <span className="font-display text-[15px] font-semibold text-ink">Thư viện Đại học</span>
              <span className="mx-2 text-ink-muted">|</span>
              <span>Phòng phục vụ bạn đọc: Thứ 2 - Thứ 7, 07:30 - 20:30</span>
            </div>
            <div className="flex flex-wrap items-center gap-4">
              <span>Quầy mượn trả tầng 2 và tầng 3</span>
              <Link to="/noi-quy" className="font-semibold text-brand hover:underline underline-offset-2">
                Quy định mượn trả
              </Link>
            </div>
          </div>
        </footer>
      </div>
    );
  }

  const side = (
    <div className="flex h-full flex-col bg-sidebar text-[#E8EAED] border-r border-white/15">
      <div className="flex items-center justify-between gap-2 px-5 py-6 border-b border-white/15">
        <Link to={ROLE_HOME[user.role] || '/'} className="flex items-center gap-3 min-w-0" onClick={() => setOpen(false)}>
          <BrandCrest className="h-10 w-10 flex-none" />
          <div className="min-w-0">
            <div className="font-display text-[20px] font-semibold leading-none text-[#F2F2EE] tracking-[-0.02em] truncate">Thư viện Đại học</div>
            <div className="mt-1.5 font-sans text-[11.5px] font-medium text-[#C8CCD0]">Quản lý và lưu hành</div>
          </div>
        </Link>
        <button
          type="button"
          aria-label="Đóng menu"
          onClick={() => setOpen(false)}
          className="inline-flex h-10 w-10 items-center justify-center rounded-[3px] text-[#C8CCD0] hover:bg-white/10 hover:text-white lg:hidden cursor-pointer"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-5" aria-label="Điều hướng quản trị">
        {groups.map((g) => (
          <div key={g}>
            <div className="px-3 pb-2 font-sans text-[11.5px] font-semibold uppercase tracking-[0.06em] text-[#9EA4AC]">{g}</div>
            <div className="space-y-1">
              {items.filter((n) => n.group === g).map((n) => (
                <NavLink
                  key={n.to}
                  to={n.to}
                  end={n.to === '/'}
                  onClick={() => setOpen(false)}
                  className={({ isActive }) =>
                    `flex min-h-[44px] sm:min-h-[40px] items-center gap-3 rounded-[3px] px-3 py-2 text-[13.5px] font-medium transition duration-150 ${
                      isActive
                        ? 'bg-brand text-white'
                        : 'text-[#D8DCE0] hover:bg-sidebar-hover hover:text-white'
                    }`
                  }
                >
                  <n.icon className="h-[17px] w-[17px] flex-none" strokeWidth={1.75} />
                  <span className="truncate">{n.label}</span>
                </NavLink>
              ))}
            </div>
          </div>
        ))}
      </nav>

      <div className="border-t border-white/15 p-4">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 flex-none items-center justify-center rounded-[3px] bg-brand text-white font-display text-[14px] font-semibold">
            {initials(user.displayName)}
          </div>
          <div className="min-w-0 flex-1">
            <div className="truncate text-[13px] font-semibold text-[#F2F2EE]">{user.displayName}</div>
            <div className="font-sans text-[11.5px] font-medium text-[#C8CCD0]">{ROLE_LABEL[user.role]}</div>
          </div>
          <button
            type="button"
            title="Đăng xuất"
            aria-label="Đăng xuất"
            className="inline-flex h-10 w-10 items-center justify-center rounded-[3px] text-[#C8CCD0] hover:bg-white/10 hover:text-white transition cursor-pointer"
            onClick={handleLogout}
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-canvas flex flex-col">
      <DemoBar />
      <div className="flex-1 lg:flex">
        <a
          href="#main-content"
          className="fixed left-4 top-4 z-50 -translate-y-24 focus:translate-y-0 transition-transform btn-pri"
        >
          Chuyển tới nội dung chính
        </a>

        <aside className="hidden w-[262px] flex-none bg-sidebar lg:block">
          <div className="sticky top-0 h-screen">{side}</div>
        </aside>

        <MobileDrawer open={open} onClose={() => setOpen(false)}>{side}</MobileDrawer>

        <header className="sticky top-0 z-20 flex items-center justify-between gap-3 border-b border-ink/15 bg-surface/95 px-4 py-3 backdrop-blur lg:hidden">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              className="inline-flex h-11 w-11 items-center justify-center rounded-[3px] text-ink hover:bg-subtle cursor-pointer"
              aria-label="Mở menu"
              aria-expanded={open}
              onClick={() => setOpen(true)}
            >
              <Menu className="h-5 w-5" />
            </button>
            <BrandCrest className="h-7 w-7 flex-none" />
            <div className="min-w-0">
              <span className="block font-display text-[17px] font-semibold leading-none truncate">Thư viện Đại học</span>
              <span className="block font-sans text-[11.5px] text-ink-muted truncate">{ROLE_LABEL[user.role]}</span>
            </div>
          </div>
        </header>

        <main id="main-content" tabIndex={-1} className="mx-auto w-full min-w-0 max-w-[1260px] flex-1 px-4 py-6 sm:px-8 sm:py-9 lg:px-10 focus:outline-none">
          <Outlet key={demoEpoch} />
        </main>
      </div>
    </div>
  );
}

export function RequireRole({ roles, children }) {
  const { user, ready } = useAuth();
  if (!ready) return <p className="muted py-12">Đang tải thông tin phiên làm việc...</p>;
  if (!user) {
    return (
      <Empty
        icon={Lock}
        title="Cần đăng nhập"
        hint="Vui lòng đăng nhập bằng tài khoản phù hợp để tiếp tục thao tác."
        action={
          <>
            <Link to="/dang-nhap" className="btn-pri">Đăng nhập</Link>
            <Link to="/" className="btn">Về trang tra cứu</Link>
          </>
        }
      />
    );
  }
  if (!roles.includes(user.role)) {
    return (
      <Empty
        icon={Lock}
        title="Không có quyền truy cập"
        hint="Tài khoản hiện tại không có quyền sử dụng chức năng này."
        action={<Link to={ROLE_HOME[user.role] || '/'} className="btn-pri">Quay về trang chính</Link>}
      />
    );
  }
  return children;
}

export { BrandCrest };
