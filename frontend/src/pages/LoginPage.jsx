import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { BookOpen, LogIn, User, Lock, ArrowLeft, Search, Clock3, ShieldCheck } from 'lucide-react';
import { useAuth } from '../components/AuthContext';

const HOME = { READER: '/', LIBRARIAN: '/tong-quan', MANAGER: '/tong-quan', ADMIN: '/tai-khoan' };   // Bảng 3.27
const SAMPLE = [
  ['Độc giả', [['sv001', 'Đang giữ 1 phiếu đặt'], ['sv002', 'Thẻ bị khóa'], ['sv003', 'Có sách quá hạn'], ['sv005', 'Chưa mượn gì']]],
  ['Thư viện', [['thuthu01', 'Nhân viên quầy'], ['quanly01', 'Quản lý'], ['quantri01', 'Quản trị hệ thống']]],
];
const POINTS = [[Search, 'Tra cứu không dấu, biết ngay sách còn hay hết'], [Clock3, 'Đặt trực tuyến, sách được giữ 24 giờ'], [ShieldCheck, 'Mỗi bản sách chỉ cấp cho một người']];

// UC-10: Đăng nhập
export default function LoginPage() {
  const [u, setU] = useState('');
  const [p, setP] = useState('');
  const [err, setErr] = useState(null);
  const [busy, setBusy] = useState(false);
  const { login } = useAuth();
  const nav = useNavigate();
  const [sp] = useSearchParams();
  const next = sp.get('next');

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const me = await login(u, p);
      nav(next && me.role === 'READER' ? next : HOME[me.role]);
    } catch (ex) { setErr(ex.message); } finally { setBusy(false); }
  };

  return (
    <div className="grid min-h-screen lg:grid-cols-[1.1fr_1fr]">
      <div className="relative hidden overflow-hidden bg-gradient-to-br from-[#032a1b] via-[#05432b] to-[#00a862] p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="absolute -right-24 top-24 h-96 w-96 rounded-full bg-white/5" />
        <div className="absolute -left-16 bottom-10 h-72 w-72 rounded-full bg-white/5" />
        <Link to="/" className="relative flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/15"><BookOpen className="h-6 w-6" /></div>
          <span className="font-display text-xl font-bold">Thư viện đại học</span>
        </Link>
        <div className="relative">
          <h1 className="text-5xl leading-[1.1]">Tra cứu, đặt mượn<br />và quản lý sách<br /><span className="text-emerald-300">trong một nơi.</span></h1>
          <ul className="mt-8 space-y-3">
            {POINTS.map(([I, t]) => (
              <li key={t} className="flex items-center gap-3 text-emerald-50/90"><span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10"><I className="h-[18px] w-[18px]" /></span>{t}</li>
            ))}
          </ul>
        </div>
        <p className="relative text-sm text-emerald-100/60">Nhóm 8 · Kiến trúc và thiết kế phần mềm</p>
      </div>

      <div className="flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-md">
          <Link to="/" className="mb-8 inline-flex items-center gap-1.5 text-sm font-medium text-gray-500 hover:text-ink"><ArrowLeft className="h-4 w-4" />Về trang tra cứu</Link>
          <h2 className="text-3xl">Đăng nhập</h2>
          <p className="mt-1 text-gray-500">Dùng tài khoản thư viện đã được cấp.</p>
          {next && <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">Đăng nhập bằng tài khoản độc giả để tiếp tục đặt mượn.</div>}
          <form onSubmit={submit} className="mt-6 space-y-4">
            <div>
              <label htmlFor="u">Tên đăng nhập</label>
              <div className="relative"><User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                <input id="u" className="input pl-9" autoComplete="username" value={u} onChange={(e) => setU(e.target.value)} /></div>
            </div>
            <div>
              <label htmlFor="p">Mật khẩu</label>
              <div className="relative"><Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                <input id="p" type="password" className="input pl-9" autoComplete="current-password" value={p} onChange={(e) => setP(e.target.value)} /></div>
            </div>
            {err && <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700">{err}</p>}
            <button className="btn-pri h-12 w-full text-base" type="submit" disabled={busy}><LogIn className="h-5 w-5" />Đăng nhập</button>
          </form>
          <div className="mt-8 rounded-2xl bg-gray-50 p-4 ring-1 ring-gray-200">
            <div className="mb-3 text-sm font-semibold text-gray-700">Tài khoản dùng thử <span className="font-normal text-gray-500">· bấm để điền sẵn</span></div>
            {SAMPLE.map(([g, list]) => (
              <div key={g} className="mb-2 last:mb-0">
                <div className="mb-1 text-[11px] font-semibold uppercase tracking-widest text-gray-400">{g}</div>
                <div className="grid grid-cols-2 gap-1.5">
                  {list.map(([name, d]) => (
                    <button type="button" key={name} onClick={() => { setU(name); setP('matkhau123'); setErr(null); }}
                      className={`rounded-xl border bg-white px-3 py-2 text-left transition hover:border-brand hover:bg-brand-mist ${u === name ? 'border-brand ring-2 ring-brand/20' : 'border-gray-200'}`}>
                      <div className="text-sm font-semibold">{name}</div><div className="text-xs text-gray-500">{d}</div>
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
