import { useEffect, useState } from 'react';
import { CheckCircle2, AlertTriangle, AlarmClock, History, Scale } from '../components/icons';
import { api } from '../api/client';
import Head from '../components/Head';
import Msg, { fromError } from '../components/Msg';
import Status from '../components/Status';
import { Avatar, SearchInput, Section, SkeletonTable, StackBar, Tabs } from '../components/ui';
import { EVENT, HistoryTable } from '../components/events';
import { fmtDate } from '../utils/format';

const LEGEND = [
  ['bg-ok', 'Sẵn sàng'],
  ['bg-brass', 'Đang giữ chỗ'],
  ['bg-loan', 'Đang mượn'],
  ['bg-warn', 'Hư hỏng'],
  ['bg-danger', 'Mất'],
  ['bg-readonly-bar', 'Đọc tại chỗ'],
];
const PAGE_SIZE = 50;

export default function HistoryPage() {
  const [rec, setRec] = useState([]);
  const [loans, setLoans] = useState([]);
  const [hist, setHist] = useState([]);
  const [status, setStatus] = useState('loading');
  const [tab, setTab] = useState('reconcile');
  const [q, setQ] = useState('');
  const [eventType, setEventType] = useState('');
  const [hasMore, setHasMore] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [msg, setMsg] = useState(null);

  const loadHist = (offset = 0, append = false) => {
    const p = new URLSearchParams({ limit: String(PAGE_SIZE), offset: String(offset) });
    if (q.trim()) p.set('q', q.trim());
    if (eventType) p.set('eventType', eventType);
    if (append) setLoadingMore(true);
    api(`/api/history?${p}`)
      .then((rows) => {
        setHist((prev) => (append ? [...prev, ...rows] : rows));
        setHasMore(rows.length === PAGE_SIZE);
      })
      .catch((e) => setMsg(fromError(e)))
      .finally(() => setLoadingMore(false));
  };

  useEffect(() => {
    setStatus('loading');
    Promise.all([api('/api/circulation/reconcile'), api('/api/circulation/loans/active')])
      .then(([a, b]) => {
        setRec(a);
        setLoans(b);
        setStatus('ready');
      })
      .catch((e) => {
        setMsg(fromError(e));
        setStatus('error');
      });
  }, []);

  useEffect(() => {
    const t = setTimeout(() => loadHist(0, false), 200);
    return () => clearTimeout(t);
  }, [q, eventType]);

  const over = loans.filter((l) => l.overdue);
  const bad = rec.filter((r) => !r.ok);
  const titleMap = {};
  loans.forEach((l) => { if (l.barcode && l.title) titleMap[l.barcode] = l.title; });

  return (
    <>
      <Head
        title="Lịch sử và đối soát"
        lead="Theo dõi nhật ký lưu hành và đối soát trạng thái bản sách theo từng đầu sách."
      />
      <Msg m={msg} />

      <Tabs
        ariaLabel="Chế độ lịch sử và đối soát"
        value={tab}
        onChange={setTab}
        tabs={[
          { value: 'reconcile', label: 'Đối soát kho sách', icon: Scale, count: rec.length || undefined },
          { value: 'log', label: 'Nhật ký giao dịch', icon: History, count: hist.length || undefined },
        ]}
      />

      {tab === 'reconcile' ? (
        status === 'loading' ? (
          <SkeletonTable rows={6} cols={7} />
        ) : (
          <>
            {status === 'ready' && rec.length > 0 && (
              <div className={`flex items-center gap-3.5 rounded-[3px] border px-5 py-4 ${
                bad.length ? 'border-danger-border bg-danger-bg text-danger' : 'border-ok-border bg-ok-bg text-ok'
              }`}>
                {bad.length ? <AlertTriangle className="h-5 w-5 flex-none" /> : <CheckCircle2 className="h-5 w-5 flex-none" />}
                <div>
                  <div className="font-display text-[20px] font-semibold">
                    {bad.length ? `Lệch số liệu ở ${bad.length} đầu sách` : 'Số liệu khớp ở mọi đầu sách'}
                  </div>
                  <div className="text-[13px] opacity-90 tabular">
                    Đã kiểm tra {rec.length} đầu sách trong kho lưu hành. Đối soát kiểm tra tổng số bản khớp với phiếu đặt và phiếu mượn đang mở.
                  </div>
                </div>
              </div>
            )}

            <Section
              title="Chi tiết theo đầu sách"
              icon={Scale}
              action={
                <div className="flex flex-wrap gap-3 text-[12px] text-ink-secondary">
                  {LEGEND.map(([c, l]) => (
                    <span key={l} className="flex items-center gap-1.5">
                      <span className={`h-2.5 w-2.5 rounded-[2px] ${c}`} />
                      {l}
                    </span>
                  ))}
                </div>
              }
            >
              <p className="mb-3 text-[12.5px] text-ink-secondary">
                Đối soát đạt khi tổng bản sẵn sàng, đang giữ chỗ và đang mượn đúng bằng số bản hợp lệ và khớp các phiếu đang mở.
              </p>
              <div className="table-wrap scroll-cue">
                <table className="w-full min-w-[760px] [&_th]:px-2.5 [&_td]:px-2.5">
                  <thead>
                    <tr>
                      <th>Đầu sách</th>
                      <th className="w-[18%] min-w-[110px]">Phân bổ</th>
                      <th className="text-right">Sẵn</th>
                      <th className="text-right">Giữ</th>
                      <th className="text-right">Mượn</th>
                      <th className="text-right">Hư/Mất</th>
                      <th className="text-right">Tại chỗ</th>
                      <th className="text-right">Tổng</th>
                      <th>Đối soát</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rec.map((r) => (
                      <tr key={r.titleId} className={r.ok ? '' : 'bg-danger-bg/40'}>
                        <td className="font-medium text-ink">{r.title}</td>
                        <td>
                          <StackBar
                            total={r.totalCopies}
                            parts={[
                              { n: r.available, cls: 'bg-ok', label: 'Sẵn sàng' },
                              { n: r.reserved, cls: 'bg-brass', label: 'Đang giữ chỗ' },
                              { n: r.borrowed, cls: 'bg-loan', label: 'Đang mượn' },
                              { n: r.damaged, cls: 'bg-warn', label: 'Hư hỏng' },
                              { n: r.lost, cls: 'bg-danger', label: 'Mất' },
                              { n: r.readOnly, cls: 'bg-readonly-bar', label: 'Đọc tại chỗ' },
                            ]}
                          />
                        </td>
                        <td className="text-right font-mono tabular">{r.available}</td>
                        <td className="text-right font-mono tabular">{r.reserved}</td>
                        <td className="text-right font-mono tabular">{r.borrowed}</td>
                        <td className="text-right font-mono tabular">{r.damaged + r.lost}</td>
                        <td className="text-right font-mono tabular">{r.readOnly}</td>
                        <td className="text-right font-mono font-semibold text-ink tabular">{r.totalCopies}</td>
                        <td>{r.ok ? <Status s="OK">Khớp</Status> : <Status s="BAD">Lệch</Status>}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Section>

            <Section title="Đang quá hạn" icon={AlarmClock} count={over.length}>
              {over.length ? (
                <div className={`grid gap-3 ${over.length > 1 ? 'md:grid-cols-2' : ''}`}>
                  {over.map((l) => (
                    <div key={l.loanId} className="card flex items-center gap-3.5 border-danger-border p-4">
                      <Avatar name={l.readerName} id={l.readerCode} />
                      <div className="min-w-0 flex-1">
                        <div className="font-semibold text-ink truncate">{l.title}</div>
                        <div className="muted tabular">{l.readerName} ({l.readerCode}) · phiếu {l.code}</div>
                      </div>
                      <span className="pill border border-danger-border bg-danger-bg text-danger tabular">hạn {fmtDate(l.dueAt)}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="flex items-center gap-2 rounded-[3px] border border-ink/15 bg-surface px-4 py-3 text-[13px] text-ink-secondary">
                  <CheckCircle2 className="h-4 w-4 text-ok" />
                  Không có phiếu quá hạn.
                </div>
              )}
            </Section>
          </>
        )
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2.5">
            <select
              className="input w-auto min-h-[42px]"
              aria-label="Loại sự kiện"
              value={eventType}
              onChange={(e) => setEventType(e.target.value)}
            >
              <option value="">Tất cả loại sự kiện</option>
              {Object.entries(EVENT).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
            <div className="w-full sm:w-80">
              <SearchInput
                id="hq"
                value={q}
                onChange={setQ}
                placeholder="Mã độc giả, bản sách, mã phiếu"
                ariaLabel="Lọc lịch sử giao dịch"
              />
            </div>
          </div>

          <HistoryTable rows={hist} titleMap={titleMap} />

          {hasMore && (
            <div className="mt-4 text-center">
              <button type="button" className="btn" disabled={loadingMore} onClick={() => loadHist(hist.length, true)}>
                {loadingMore ? 'Đang tải...' : 'Tải thêm'}
              </button>
            </div>
          )}
        </div>
      )}
    </>
  );
}
