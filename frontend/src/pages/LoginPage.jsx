import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { LogIn, User, Lock, ArrowLeft, Search, Clock3, ShieldCheck, Eye, EyeOff, ChevronDown } from '../components/icons';
import { useAuth } from '../components/AuthContext';
import { BrandCrest } from '../components/Layout';

const HOME = { READER: '/', LIBRARIAN: '/tong-quan', MANAGER: '/tong-quan', ADMIN: '/tai-khoan' };
const SAMPLE_READERS = [
  ['sv001', 'Đang giữ 1 phiếu đặt'],
  ['sv002', 'Thẻ bị khóa'],
  ['sv003', 'Có sách quá hạn'],
  ['sv004', 'Đủ 5 sách tham khảo'],
  ['sv005', 'Chưa mượn sách'],
  ['gv001', 'Tài khoản giảng viên'],
];
const SAMPLE_STAFF = [
  ['thuthu01', 'Nhân viên'],
  ['quanly01', 'Quản lý'],
  ['quantri01', 'Quản trị'],
];
const POINTS = [
  [Search, 'Tra cứu', 'Tìm có dấu hoặc không dấu, hiển thị vị trí giá và số bản sẵn sàng.'],
  [Clock3, 'Đặt giữ', 'Đặt mượn trực tuyến và giữ sách 24 giờ tại quầy mượn trả.'],
  [ShieldCheck, 'Theo dõi', 'Kiểm tra hạn trả, gia hạn trực tuyến và lịch sử mượn trả rõ ràng.'],
];

export default function LoginPage() {
  const [u, setU] = useState('');
  const [p, setP] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [showDemo, setShowDemo] = useState(true);
  const [err, setErr] = useState(null);
  const [busy, setBusy] = useState(false);
  const [busyUser, setBusyUser] = useState(null);
  const { login } = useAuth();
  const nav = useNavigate();
  const [sp] = useSearchParams();
  const next = sp.get('next');

  const safeNext = next && next.startsWith('/') && !next.startsWith('//') ? next : null;

  const submit = async (e) => {
    e.preventDefault();
    if (!u.trim() || !p) {
      setErr('Vui lòng nhập đầy đủ tên đăng nhập và mật khẩu.');
      return;
    }
    setBusy(true);
    try {
      const me = await login(u.trim(), p);
      nav(safeNext && me.role === 'READER' ? safeNext : HOME[me.role]);
    } catch (ex) {
      setErr(ex.message);
    } finally {
      setBusy(false);
    }
  };

  const quickSignIn = async (name) => {
    if (busy) return;
    setU(name);
    setP('matkhau123');
    setErr(null);
    setBusy(true);
    setBusyUser(name);
    try {
      const me = await login(name, 'matkhau123');
      nav(safeNext && me.role === 'READER' ? safeNext : HOME[me.role]);
    } catch (ex) {
      setErr(ex.message);
    } finally {
      setBusy(false);
      setBusyUser(null);
    }
  };

  return (
    <div className="grid min-h-screen bg-canvas lg:grid-cols-[1.1fr_1fr]">
      <div className="relative hidden overflow-hidden bg-sidebar px-11 py-9 text-[#F2F2EE] lg:flex lg:flex-col lg:justify-between border-r border-ink">
        <img
          src="/assets/backgrounds/library-hall-login-v2.jpg"
          alt="Không gian phòng đọc chính của thư viện đại học"
          className="absolute inset-0 h-full w-full object-cover object-center brightness-[0.88] saturate-[1.04]"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0"
          style={{
            background: 'linear-gradient(175deg, rgba(18,22,28,0.80) 0%, rgba(22,20,18,0.44) 44%, rgba(16,20,26,0.88) 100%)',
          }}
        />

        <div className="relative flex items-center justify-between gap-4 border-b border-white/15 pb-5">
          <Link to="/" className="flex items-center gap-3.5 w-fit">
            <BrandCrest className="h-11 w-11" />
            <div>
              <div className="font-display text-[23px] font-semibold leading-none text-[#F2F2EE] tracking-[-0.02em]">Thư viện Đại học</div>
              <div className="mt-1.5 font-sans text-[12px] font-medium text-[#C8CCD0]">Tra cứu và lưu hành</div>
            </div>
          </Link>
        </div>

        <div className="relative my-8 max-w-xl">
          <h1 className="font-display text-[44px] xl:text-[50px] font-semibold leading-[1.08] tracking-[-0.028em] text-[#F2F2EE]">
            Tra cứu, đặt mượn và quản lý kho sách trong một nơi.
          </h1>

          <div className="mt-8 rounded-[3px] border border-white/15 bg-[#14181F]/60 backdrop-blur-[6px]">
            {POINTS.map(([I, label, text], idx) => (
              <div
                key={label}
                className={`flex items-start gap-4 px-5 py-3.5 ${idx > 0 ? 'border-t border-white/15' : ''}`}
              >
                <div className="mt-0.5 flex h-8 w-8 flex-none items-center justify-center rounded-[2px] border border-white/25 bg-white/10 text-[#F2F2EE]">
                  <I className="h-4 w-4" strokeWidth={1.75} />
                </div>
                <div className="min-w-0">
                  <div className="font-sans text-[12px] font-semibold text-[#D8DCE0]">{label}</div>
                  <div className="mt-0.5 text-[14px] leading-snug text-[#F2F2EE]">{text}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="relative flex items-center justify-between gap-4 border-t border-white/15 pt-4">
          <p className="font-mono text-[11px] uppercase tracking-[0.06em] text-[#C8CCD0]">
            Thư viện trung tâm · Cổng tra cứu và lưu hành
          </p>
          <span className="h-2 w-2 rounded-[1px] bg-seal" aria-hidden="true" />
        </div>
      </div>

      <main className="flex items-center justify-center p-5 sm:p-8 lg:p-10">
        <div className="w-full max-w-[440px]">
          <div className="mb-5 flex items-center justify-between gap-3">
            <Link to="/" className="inline-flex items-center gap-2 font-sans text-[13px] font-semibold text-ink-secondary hover:text-ink transition">
              <ArrowLeft className="h-4 w-4" />
              Về trang tra cứu
            </Link>
            <Link to="/" className="flex items-center gap-2 lg:hidden">
              <BrandCrest className="h-7 w-7" />
              <span className="font-display text-[17px] font-semibold text-ink">Thư viện Đại học</span>
            </Link>
          </div>

          <div className="rounded-[4px] border border-ink/20 bg-surface p-6 sm:p-8 shadow-card">
            <div className="border-b border-ink/15 pb-4">
              <h2 className="font-display text-[32px] font-semibold leading-none text-ink">Đăng nhập</h2>
              <p className="mt-2 text-[13.5px] text-ink-secondary">Sử dụng tài khoản thư viện đã được cấp.</p>
            </div>

            {next && (
              <div className="mt-4 rounded-[3px] border border-brass-border bg-brass-bg px-3.5 py-2.5 text-[13px] text-brass">
                Đăng nhập bằng tài khoản độc giả để tiếp tục đặt mượn tài liệu.
              </div>
            )}

            <form onSubmit={submit} className="mt-5 space-y-4">
              <div>
                <label htmlFor="u">Tên đăng nhập</label>
                <div className="relative">
                  <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
                  <input
                    id="u"
                    required
                    className="input pl-10 font-mono text-[13.5px]"
                    autoComplete="username"
                    placeholder="Nhập tên đăng nhập"
                    value={u}
                    onChange={(e) => { setU(e.target.value); if (err) setErr(null); }}
                  />
                </div>
              </div>
              <div>
                <label htmlFor="p">Mật khẩu</label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
                  <input
                    id="p"
                    required
                    type={showPw ? 'text' : 'password'}
                    className="input pl-10 pr-11"
                    autoComplete="current-password"
                    placeholder="Nhập mật khẩu"
                    value={p}
                    onChange={(e) => { setP(e.target.value); if (err) setErr(null); }}
                  />
                  <button
                    type="button"
                    aria-label={showPw ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                    onClick={() => setShowPw((v) => !v)}
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 flex h-9 w-9 items-center justify-center rounded-[2px] text-ink-muted hover:bg-subtle hover:text-ink cursor-pointer"
                  >
                    {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              {err && (
                <p role="alert" className="rounded-[3px] border border-danger-border bg-danger-bg px-3.5 py-2.5 text-[13px] text-danger">
                  {err}
                </p>
              )}

              <button className="btn-pri h-11 w-full text-[14.5px]" type="submit" disabled={busy}>
                <LogIn className="h-4 w-4" />
                {busy && !busyUser ? 'Đang đăng nhập...' : 'Đăng nhập'}
              </button>
            </form>
          </div>

          <div className="mt-4 rounded-[4px] border border-ink/15 bg-surface shadow-card">
            <button
              type="button"
              aria-expanded={showDemo}
              onClick={() => setShowDemo((v) => !v)}
              className="flex w-full items-center justify-between px-4 py-3 text-left cursor-pointer hover:bg-canvas/60 transition"
            >
              <span className="font-sans text-[12.5px] font-semibold text-ink-secondary">
                Tài khoản dùng thử (bấm để đăng nhập)
              </span>
              <ChevronDown className={`h-4 w-4 text-ink-muted transition-transform ${showDemo ? 'rotate-180' : ''}`} />
            </button>

            {showDemo && (
              <div className="border-t border-rule px-4 py-3.5 space-y-3">
                <div className="text-[12px] text-ink-muted">
                  Mật khẩu chung: <span className="code">matkhau123</span>
                </div>
                <div>
                  <div className="mb-1.5 font-sans text-[12px] font-semibold text-ink-muted">Độc giả</div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {SAMPLE_READERS.map(([name, d]) => {
                      const active = u === name;
                      const loadingThis = busyUser === name;
                      return (
                        <button
                          type="button"
                          key={name}
                          disabled={busy}
                          onClick={() => quickSignIn(name)}
                          className={`rounded-[3px] border px-3 py-2 text-left transition cursor-pointer disabled:opacity-65 ${
                            active ? 'border-brand bg-brand-mist' : 'border-ink/15 bg-canvas/60 hover:border-ink/40 hover:bg-surface'
                          }`}
                        >
                          <div className="font-mono text-[12px] font-semibold text-ink">
                            {loadingThis ? 'Đang vào...' : name}
                          </div>
                          <div className="text-[11.5px] text-ink-secondary leading-snug">{d}</div>
                        </button>
                      );
                    })}
                  </div>
                </div>
                <div>
                  <div className="mb-1.5 font-sans text-[12px] font-semibold text-ink-muted">Nhân sự thư viện</div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {SAMPLE_STAFF.map(([name, d]) => {
                      const active = u === name;
                      const loadingThis = busyUser === name;
                      return (
                        <button
                          type="button"
                          key={name}
                          disabled={busy}
                          onClick={() => quickSignIn(name)}
                          className={`rounded-[3px] border px-2.5 py-2 text-left transition cursor-pointer disabled:opacity-65 ${
                            active ? 'border-brand bg-brand-mist' : 'border-ink/15 bg-canvas/60 hover:border-ink/40 hover:bg-surface'
                          }`}
                        >
                          <div className="font-mono text-[11.5px] font-semibold text-ink truncate">
                            {loadingThis ? 'Đang vào...' : name}
                          </div>
                          <div className="text-[11px] text-ink-secondary leading-snug">{d}</div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
