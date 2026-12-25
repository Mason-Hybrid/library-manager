import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, Search, BookMarked, ClipboardList, RotateCcw, Library, Users, ShieldCheck, Settings2, History,
  LogOut, LogIn, Menu, X, BookOpen, Lock,
} from 'lucide-react';
import { ROLE_LABEL, useAuth } from './AuthContext';
import { Empty } from './ui';

export const NAV = [
  { to: '/tong-quan', label: 'Tổng quan', icon: LayoutDashboard, roles: ['LIBRARIAN', 'MANAGER'], group: 'Chung' },
  { to: '/', label: 'Tra cứu', icon: Search, roles: null, group: 'Chung' },
  { to: '/sach-cua-toi', label: 'Sách của tôi', icon: BookMarked, roles: ['READER'], group: 'Chung' },
  { to: '/dat-muon', label: 'Đặt mượn', icon: BookOpen, roles: [], group: 'Chung' },
  { to: '/lap-phieu', label: 'Lập phiếu mượn', icon: ClipboardList, roles: ['LIBRARIAN'], group: 'Lưu hành' },
  { to: '/tra-sach', label: 'Trả và gia hạn', icon: RotateCcw, roles: ['LIBRARIAN'], group: 'Lưu hành' },
  { to: '/quan-ly-sach', label: 'Sách và bản sách', icon: Library, roles: ['LIBRARIAN'], group: 'Danh mục' },
  { to: '/doc-gia', label: 'Độc giả', icon: Users, roles: ['LIBRARIAN'], group: 'Danh mục' },
  { to: '/quy-dinh', label: 'Quy định mượn trả', icon: Settings2, roles: ['MANAGER'], group: 'Quản lý' },
  { to: '/lich-su', label: 'Lịch sử và đối soát', icon: History, roles: ['LIBRARIAN', 'MANAGER'], group: 'Quản lý' },
  { to: '/tai-khoan', label: 'Tài khoản', icon: ShieldCheck, roles: ['ADMIN'], group: 'Quản trị' },
];

const initials = (s = '') => s.split(' ').filter(Boolean).slice(-2).map((w) => w[0]).join('').toUpperCase();

export default function Layout() {
  const { user, logout } = useAuth();
  const nav = useNavigate();
  const [open, setOpen] = useState(false);
  const items = NAV.filter((n) => !n.roles || (user && n.roles.includes(user.role)));
  const groups = [...new Set(items.map((n) => n.group))];

  const side = (
    <div className="flex h-full flex-col bg-gradient-to-b from-[#05432b] to-[#032a1b] text-emerald-50">
      <Link to="/" className="flex items-center gap-3 px-5 py-6" onClick={() => setOpen(false)}>
        <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-brand text-white shadow-lg shadow-black/20"><BookOpen className="h-6 w-6" /></div>
        <div>
          <div className="font-display text-lg font-bold leading-tight text-white">Thư viện đại học</div>
          <div className="text-xs text-emerald-200/70">Hệ thống quản lý mượn trả</div>
        </div>
      </Link>
      <nav className="flex-1 space-y-5 overflow-y-auto px-3 pb-4">
        {groups.map((g) => (
          <div key={g}>
            <div className="px-3 pb-1.5 text-[11px] font-semibold uppercase tracking-widest text-emerald-200/50">{g}</div>
            {items.filter((n) => n.group === g).map((n) => (
              <NavLink key={n.to} to={n.to} end onClick={() => setOpen(false)}
                className={({ isActive }) => `group mb-0.5 flex items-center gap-3 rounded-xl px-3 py-2.5 text-[15px] font-medium ${isActive ? 'bg-white text-[#05432b] shadow-sm' : 'text-emerald-50/85 hover:bg-white/10 hover:text-white'}`}>
                <n.icon className="h-[18px] w-[18px]" />{n.label}
              </NavLink>
            ))}
          </div>
        ))}
      </nav>
      <div className="border-t border-white/10 p-4">
        {user ? (
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 flex-none items-center justify-center rounded-full bg-brand font-display font-bold text-white">{initials(user.displayName)}</div>
            <div className="min-w-0 flex-1">
              <div className="truncate text-sm font-semibold text-white">{user.displayName}</div>
              <div className="text-xs text-emerald-200/70">{ROLE_LABEL[user.role]}</div>
            </div>
            <button title="Đăng xuất" aria-label="Đăng xuất" className="rounded-lg p-2 text-emerald-100 hover:bg-white/10" onClick={async () => { await logout(); nav('/'); }}>
              <LogOut className="h-5 w-5" /><span className="sr-only">Đăng xuất</span>
            </button>
          </div>
        ) : (
          <button className="btn-pri w-full" onClick={() => { setOpen(false); nav('/dang-nhap'); }}><LogIn className="h-4 w-4" />Đăng nhập</button>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen lg:flex">
      <aside className="hidden w-64 flex-none bg-[#032a1b] lg:block"><div className="sticky top-0 h-screen">{side}</div></aside>
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-black/40" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-72">{side}</aside>
        </div>
      )}
      <header className="sticky top-0 z-20 flex items-center gap-3 border-b border-gray-200 bg-white/90 px-4 py-3 backdrop-blur lg:hidden">
        <button className="rounded-lg p-2 hover:bg-gray-100" aria-label="Mở menu" onClick={() => setOpen(true)}>{open ? <X /> : <Menu />}</button>
        <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-brand text-white"><BookOpen className="h-4 w-4" /></div>
        <span className="font-display font-bold">Thư viện đại học</span>
      </header>
      <main className="mx-auto w-full min-w-0 max-w-[1280px] flex-1 px-4 py-6 sm:px-8 sm:py-8">
        <Outlet />
      </main>
    </div>
  );
}

export function RequireRole({ roles, children }) {
  const { user, ready } = useAuth();
  if (!ready) return <p>Đang tải…</p>;
  if (!user) return <Empty icon={Lock} title="Cần đăng nhập" hint={<>Vui lòng <a className="font-semibold text-brand-dark underline" href="/dang-nhap">đăng nhập</a> để dùng chức năng này.</>} />;
  if (!roles.includes(user.role)) return <Empty icon={Lock} title="Không có quyền truy cập" hint="Tài khoản hiện tại không có quyền dùng chức năng này." />;
  return children;
}
