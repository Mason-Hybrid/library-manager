import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Library, BookCopy, BookUp, BookmarkCheck, AlarmClock, Activity, CheckCircle2, AlertTriangle, ArrowRight, RotateCcw, RefreshCw } from '../components/icons';
import { api } from '../api/client';
import Head from '../components/Head';
import Msg, { fromError } from '../components/Msg';
import { SkeletonTable, Stat } from '../components/ui';
import { useAuth } from '../components/AuthContext';
import { EVENT, EV_ICON } from '../components/events';
import { fmtDate, fmtDateTime } from '../utils/format';

function Donut({ parts, total }) {
  const R = 52;
  const C = 2 * Math.PI * R;
  let off = 0;
  return (
    <svg viewBox="0 0 140 140" className="h-40 w-40 -rotate-90" aria-label="Biểu đồ phân bổ bản sách">
      <circle cx="70" cy="70" r={R} fill="none" stroke="#E7E7E2" strokeWidth="16" />
      {parts.map((p) => {
        const len = total ? (p.n / total) * C : 0;
        const el = (
          <circle
            key={p.label}
            cx="70"
            cy="70"
            r={R}
            fill="none"
            stroke={p.color}
            strokeWidth="16"
            strokeDasharray={`${len} ${C - len}`}
            strokeDashoffset={-off}
          >
            <title>{`${p.label}: ${p.n}`}</title>
          </circle>
        );
        off += len;
        return el;
      })}
    </svg>
  );
}

export default function DashboardPage() {
  const [rec, setRec] = useState([]);
  const [loans, setLoans] = useState([]);
  const [hist, setHist] = useState([]);
  const [stats, setStats] = useState({ todayCount: 0, totalCount: 0 });
  const [loadedAt, setLoadedAt] = useState(null);
  const [status, setStatus] = useState('loading');
  const [msg, setMsg] = useState(null);
  const { user } = useAuth();

  const load = () => {
    setStatus('loading');
    setMsg(null);
    Promise.all([
      api('/api/circulation/reconcile'),
      api('/api/circulation/loans/active'),
      api('/api/history?limit=10'),
      api('/api/history/stats'),
    ])
      .then(([a, b, c, d]) => {
        setRec(a);
        setLoans(b);
        setHist(c);
        setStats(d);
        setLoadedAt(new Date());
        setStatus('ready');
      })
      .catch((e) => {
        setMsg(fromError(e));
        setStatus('error');
      });
  };
  useEffect(() => { load(); }, []);

  const sum = (k) => rec.reduce((s, r) => s + (r[k] || 0), 0);
  const totalCopies = sum('totalCopies');
  const over = loans.filter((l) => l.overdue);
  const bad = rec.filter((r) => !r.ok);
  const parts = [
    { k: 'available', label: 'Sẵn sàng', color: '#1B5E3A' },
    { k: 'reserved', label: 'Đang giữ chỗ', color: '#855814' },
    { k: 'borrowed', label: 'Đang mượn', color: '#1E3A5F' },
    { k: 'damaged', label: 'Hư hỏng', color: '#C26D1F' },
    { k: 'lost', label: 'Mất', color: '#B42318' },
    { k: 'readOnly', label: 'Đọc tại chỗ', color: '#64748B' },
  ].map((p) => ({ ...p, n: sum(p.k) }));

  const top = [...rec].sort((a, b) => b.borrowed + b.reserved - (a.borrowed + a.reserved)).slice(0, 6);
  const titleMap = {};
  loans.forEach((l) => { if (l.barcode && l.title) titleMap[l.barcode] = l.title; });

  return (
    <>
      <Head
        title="Tổng quan thư viện"
        lead={`Xin chào ${user?.displayName || ''}.${loadedAt ? ` Số liệu cập nhật lúc ${fmtDateTime(loadedAt)}.` : ''}`}
        actions={
          <button type="button" className="btn" onClick={load} disabled={status === 'loading'}>
            <RefreshCw className="h-4 w-4" />
            Làm mới
          </button>
        }
      />
      <Msg m={msg} />

      <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 2xl:grid-cols-6">
        <Stat icon={Library} value={status === 'loading' ? '-' : rec.length} label="Đầu sách" to={user?.role === 'LIBRARIAN' ? '/quan-ly-sach' : undefined} />
        <Stat icon={BookCopy} value={status === 'loading' ? '-' : totalCopies} label="Tổng bản sách" to={user?.role === 'LIBRARIAN' ? '/quan-ly-sach' : undefined} />
        <Stat icon={BookUp} value={status === 'loading' ? '-' : sum('borrowed')} label="Đang mượn" to={user?.role === 'LIBRARIAN' ? '/tra-sach' : '/lich-su'} />
        <Stat icon={BookmarkCheck} value={status === 'loading' ? '-' : sum('reserved')} label="Đang giữ chỗ" to="/lich-su" />
        <Stat icon={AlarmClock} value={status === 'loading' ? '-' : over.length} label="Phiếu quá hạn" warn={over.length > 0} to={user?.role === 'LIBRARIAN' ? '/tra-sach?filter=overdue' : '/lich-su'} />
        <Stat icon={Activity} value={status === 'loading' ? '-' : stats.todayCount} label="Giao dịch hôm nay" to="/lich-su" />
      </div>

      {status === 'loading' ? (
        <div className="mt-6">
          <SkeletonTable rows={4} cols={3} />
        </div>
      ) : status === 'ready' && (
        <>
          <div className="mt-6 grid gap-5 lg:grid-cols-2">
            <div className="card p-6">
              <h2 className="section-title mb-4">Tình trạng bản sách</h2>
              <div className="flex flex-wrap items-center gap-7">
                <div className="relative flex-none">
                  <Donut parts={parts} total={totalCopies} />
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="font-display text-[30px] font-semibold leading-none text-ink tabular">{totalCopies}</span>
                    <span className="mt-1 text-[11px] text-ink-muted">bản sách</span>
                  </div>
                </div>
                <ul className="min-w-[200px] flex-1 space-y-2">
                  {parts.map((p) => (
                    <li key={p.k} className="flex items-center gap-2.5 text-[13px]">
                      <span className="h-2.5 w-2.5 flex-none rounded-[2px]" style={{ backgroundColor: p.color }} />
                      <span className="flex-1 text-ink-secondary">{p.label}</span>
                      <span className="font-mono text-[13px] font-semibold text-ink tabular">{p.n}</span>
                      <span className="w-10 text-right font-mono text-[12px] text-ink-muted tabular">
                        {totalCopies ? Math.round((p.n / totalCopies) * 100) : 0}%
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
              {rec.length > 0 && (
                <div className={`mt-5 flex items-center gap-2 rounded-[3px] border px-3.5 py-2.5 text-[13px] font-medium ${
                  bad.length ? 'border-danger-border bg-danger-bg text-danger' : 'border-ok-border bg-ok-bg text-ok'
                }`}>
                  {bad.length ? <AlertTriangle className="h-4 w-4 flex-none" /> : <CheckCircle2 className="h-4 w-4 flex-none" />}
                  {bad.length ? `Đối soát lệch ở ${bad.length} đầu sách` : `Đối soát khớp ở cả ${rec.length} đầu sách`}
                </div>
              )}
            </div>

            <div className="card p-6">
              <h2 className="section-title mb-4">Đầu sách được mượn và đặt nhiều</h2>
              <ul className="space-y-3.5">
                {top.map((r) => (
                  <li key={r.titleId}>
                    <div className="flex items-baseline justify-between gap-3 text-[13px]">
                      <span className="truncate font-medium text-ink">{r.title}</span>
                      <span className="flex-none font-mono text-[12px] text-ink-muted tabular">
                        {r.borrowed + r.reserved}/{r.valid} bản
                      </span>
                    </div>
                    <div className="mt-1.5 flex h-2 overflow-hidden rounded-[2px] border border-ink/10 bg-subtle">
                      <div className="bg-loan" style={{ width: `${(r.borrowed / Math.max(r.valid, 1)) * 100}%` }} />
                      <div className="bg-brass" style={{ width: `${(r.reserved / Math.max(r.valid, 1)) * 100}%` }} />
                    </div>
                  </li>
                ))}
              </ul>
              <div className="mt-5 flex gap-4 border-t border-rule pt-3.5 text-[12px] text-ink-secondary">
                <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-[1px] bg-loan" />Đang mượn</span>
                <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-[1px] bg-brass" />Đang giữ chỗ</span>
              </div>
            </div>
          </div>

          <div className="mt-6 grid items-stretch gap-5 lg:grid-cols-2">
            <div className="card flex flex-col p-6">
              <h2 className="section-title mb-3">
                <AlarmClock className="h-[18px] w-[18px] text-danger" strokeWidth={1.75} />
                Phiếu quá hạn
              </h2>
              <ul className="divide-y divide-rule">
                {over.map((l) => (
                  <li key={l.loanId} className="py-2.5 first:pt-1 last:pb-0">
                    <Link
                      to={user?.role === 'LIBRARIAN' ? '/tra-sach?filter=overdue' : '/lich-su'}
                      className="flex items-center justify-between gap-3 rounded-[3px] px-2 py-1.5 -mx-2 hover:bg-canvas/80 transition"
                    >
                      <div className="min-w-0">
                        <div className="text-[14px] font-medium leading-snug text-ink">{l.title}</div>
                        <div className="mt-0.5 text-[12px] text-ink-secondary tabular">
                          <span className="font-mono">{l.code}</span> · {l.readerCode} {l.readerName}
                        </div>
                      </div>
                      <span className="pill border border-danger-border bg-danger-bg text-danger tabular">hạn {fmtDate(l.dueAt)}</span>
                    </Link>
                  </li>
                ))}
                {!over.length && (
                  <li className="flex items-center gap-2 py-3 text-[13px] text-ink-secondary">
                    <CheckCircle2 className="h-4 w-4 text-ok" />
                    Không có phiếu quá hạn.
                  </li>
                )}
              </ul>
            </div>

            <div className="card flex flex-col p-6">
              <h2 className="section-title mb-3">
                <Activity className="h-[18px] w-[18px] text-ink-secondary" strokeWidth={1.75} />
                Giao dịch gần nhất
              </h2>
              <ol className="divide-y divide-rule">
                {hist.slice(0, 6).map((e) => {
                  const [I, c] = EV_ICON[e.eventType] || [RotateCcw, 'bg-subtle text-ink-secondary border border-ink/20'];
                  return (
                    <li key={e.eventId} className="flex items-center gap-3 py-2.5 first:pt-1">
                      <div className={`flex h-8 w-8 flex-none items-center justify-center rounded-[3px] ${c}`}>
                        <I className="h-3.5 w-3.5" strokeWidth={1.75} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="text-[13px] font-semibold text-ink">{EVENT[e.eventType]}</span>
                          <span className="flex-none font-mono text-[11px] text-ink-muted tabular">
                            {fmtDateTime(e.occurredAt)}
                          </span>
                        </div>
                        <div className="truncate text-[12px] text-ink-secondary">
                          {[e.title || (e.barcode ? titleMap[e.barcode] : null), e.readerCode, e.barcode, e.refId].filter(Boolean).join(' · ')}{(e.performedByName || e.performedBy) ? ` · bởi ${e.performedByName || e.performedBy}` : ''}
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ol>
              <Link className="mt-4 inline-flex items-center gap-1.5 text-[13px] font-semibold text-brand hover:underline underline-offset-2" to="/lich-su">
                Xem toàn bộ lịch sử
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </>
      )}
    </>
  );
}
