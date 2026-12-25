import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Library, BookCopy, BookUp, BookmarkCheck, AlarmClock, Activity, CheckCircle2, AlertTriangle, ArrowRight, RotateCcw } from 'lucide-react';
import { api } from '../api/client';
import Head from '../components/Head';
import Msg, { fromError } from '../components/Msg';
import { useAuth } from '../components/AuthContext';
import { EVENT, EV_ICON } from '../components/events';

function Donut({ parts, total }) {
  const R = 52, C = 2 * Math.PI * R;
  let off = 0;
  return (
    <svg viewBox="0 0 140 140" className="h-40 w-40 -rotate-90">
      <circle cx="70" cy="70" r={R} fill="none" stroke="#f1f5f9" strokeWidth="18" />
      {parts.map((p) => {
        const len = total ? (p.n / total) * C : 0;
        const el = <circle key={p.label} cx="70" cy="70" r={R} fill="none" stroke={p.color} strokeWidth="18" strokeDasharray={`${len} ${C - len}`} strokeDashoffset={-off}><title>{`${p.label}: ${p.n}`}</title></circle>;
        off += len;
        return el;
      })}
    </svg>
  );
}

// Trang tổng quan cho Nhân viên và Quản lý: số liệu lấy trực tiếp từ đối soát, phiếu mượn và lịch sử
export default function DashboardPage() {
  const [rec, setRec] = useState([]);
  const [loans, setLoans] = useState([]);
  const [hist, setHist] = useState([]);
  const [msg, setMsg] = useState(null);
  const { user } = useAuth();

  useEffect(() => {
    Promise.all([api('/api/circulation/reconcile'), api('/api/circulation/loans/active'), api('/api/history')])
      .then(([a, b, c]) => { setRec(a); setLoans(b); setHist(c); }).catch((e) => setMsg(fromError(e)));
  }, []);

  const sum = (k) => rec.reduce((s, r) => s + r[k], 0);
  const valid = sum('valid');
  const today = new Date().toDateString();
  const todayEvents = hist.filter((e) => new Date(e.occurredAt).toDateString() === today);
  const over = loans.filter((l) => l.overdue);
  const bad = rec.filter((r) => !r.ok);
  const parts = [
    { k: 'available', label: 'Sẵn sàng', color: '#00a862' },
    { k: 'reserved', label: 'Đang giữ chỗ', color: '#f59e0b' },
    { k: 'borrowed', label: 'Đang mượn', color: '#0ea5e9' },
  ].map((p) => ({ ...p, n: sum(p.k) }));
  const tiles = [
    { v: rec.length, l: 'Đầu sách cho mượn về', icon: Library, c: 'bg-emerald-100 text-emerald-700' },
    { v: valid, l: 'Bản sách hợp lệ', icon: BookCopy, c: 'bg-teal-100 text-teal-700' },
    { v: sum('borrowed'), l: 'Bản đang mượn', icon: BookUp, c: 'bg-sky-100 text-sky-700' },
    { v: sum('reserved'), l: 'Bản đang giữ chỗ', icon: BookmarkCheck, c: 'bg-amber-100 text-amber-700' },
    { v: over.length, l: 'Phiếu quá hạn', icon: AlarmClock, c: over.length ? 'bg-red-100 text-red-700' : 'bg-gray-100 text-gray-500', warn: over.length > 0 },
    { v: todayEvents.length, l: 'Giao dịch hôm nay', icon: Activity, c: 'bg-violet-100 text-violet-700' },
  ];
  const top = [...rec].sort((a, b) => b.borrowed + b.reserved - (a.borrowed + a.reserved)).slice(0, 6);

  return (
    <>
      <Head title="Tổng quan thư viện" lead={`Xin chào ${user?.displayName || ''}. Tình hình kho sách và lưu hành tính đến ${new Date().toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit', year: 'numeric' })}.`} />
      <Msg m={msg} />
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6">
        {tiles.map((t) => (
          <div key={t.l} className={`card p-4 ${t.warn ? 'border-red-200' : ''}`}>
            <div className={`mb-3 flex h-10 w-10 items-center justify-center rounded-xl ${t.c}`}><t.icon className="h-5 w-5" /></div>
            <div className={`font-display text-3xl font-bold ${t.warn ? 'text-red-600' : ''}`}>{t.v}</div>
            <div className="text-sm text-gray-500">{t.l}</div>
          </div>
        ))}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <div className="card">
          <div className="section-title">Tình trạng bản sách</div>
          <div className="flex flex-wrap items-center gap-6">
            <div className="relative">
              <Donut parts={parts} total={valid} />
              <div className="absolute inset-0 flex flex-col items-center justify-center"><span className="font-display text-3xl font-bold">{valid}</span><span className="text-xs text-gray-500">bản hợp lệ</span></div>
            </div>
            <ul className="flex-1 space-y-2.5">
              {parts.map((p) => (
                <li key={p.k} className="flex items-center gap-2 text-sm"><span className="h-3 w-3 rounded" style={{ background: p.color }} />
                  <span className="flex-1 text-gray-600">{p.label}</span><b className="font-display text-base">{p.n}</b>
                  <span className="w-12 text-right text-gray-400">{valid ? Math.round((p.n / valid) * 100) : 0}%</span></li>
              ))}
            </ul>
          </div>
          <div className={`mt-5 flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-medium ${bad.length ? 'bg-red-50 text-red-700' : 'bg-emerald-50 text-emerald-700'}`}>
            {bad.length ? <AlertTriangle className="h-4 w-4" /> : <CheckCircle2 className="h-4 w-4" />}
            {bad.length ? `Đối soát lệch ở ${bad.length} đầu sách` : 'Đối soát khớp ở mọi đầu sách'}
          </div>
        </div>

        <div className="card">
          <div className="section-title">Đầu sách được mượn và đặt nhiều</div>
          <ul className="space-y-3">
            {top.map((r) => (
              <li key={r.titleId}>
                <div className="flex justify-between text-sm"><span className="truncate pr-3 font-medium">{r.title}</span><span className="flex-none text-gray-500">{r.borrowed + r.reserved}/{r.valid} bản</span></div>
                <div className="mt-1 flex h-2 overflow-hidden rounded-full bg-gray-100">
                  <div className="bg-sky-500" style={{ width: `${(r.borrowed / Math.max(r.valid, 1)) * 100}%` }} />
                  <div className="bg-amber-400" style={{ width: `${(r.reserved / Math.max(r.valid, 1)) * 100}%` }} />
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <div className="card">
          <div className="section-title"><AlarmClock className="h-5 w-5 text-red-500" />Phiếu quá hạn</div>
          <ul>{over.map((l) => (
            <li key={l.loanId} className="flex items-center justify-between gap-3 border-b border-gray-100 py-2.5 last:border-0">
              <div><div className="font-medium">{l.title}</div><div className="text-sm text-gray-500">{l.code} · {l.readerCode} {l.readerName}</div></div>
              <span className="pill bg-red-50 text-red-700 ring-1 ring-inset ring-red-600/20">hạn {l.dueAt}</span>
            </li>))}
            {!over.length && <li className="flex items-center gap-2 py-3 text-sm text-gray-500"><CheckCircle2 className="h-4 w-4 text-emerald-600" />Không có phiếu quá hạn.</li>}</ul>
        </div>
        <div className="card">
          <div className="section-title"><Activity className="h-5 w-5 text-violet-500" />Giao dịch gần nhất</div>
          <ol className="relative">{hist.slice(0, 7).map((e) => {
            const [I, c] = EV_ICON[e.eventType] || [RotateCcw, 'bg-gray-100 text-gray-600'];
            return (
              <li key={e.eventId} className="flex gap-3 pb-3">
                <div className={`flex h-9 w-9 flex-none items-center justify-center rounded-full ${c}`}><I className="h-4 w-4" /></div>
                <div className="min-w-0 flex-1 border-b border-gray-100 pb-3">
                  <div className="flex justify-between gap-2"><b className="text-[15px]">{EVENT[e.eventType]}</b>
                    <span className="flex-none text-xs text-gray-400">{new Date(e.occurredAt).toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' })}</span></div>
                  <div className="truncate text-sm text-gray-500">{[e.readerCode, e.barcode, e.refId].filter(Boolean).join(' · ')}{e.performedBy ? ` · bởi ${e.performedBy}` : ''}</div>
                </div>
              </li>);
          })}</ol>
          <Link className="inline-flex items-center gap-1 text-sm font-semibold text-brand-dark hover:underline" to="/lich-su">Xem toàn bộ lịch sử<ArrowRight className="h-4 w-4" /></Link>
        </div>
      </div>
    </>
  );
}
