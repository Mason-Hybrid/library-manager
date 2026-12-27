import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookUp, BookmarkCheck, AlarmClock, Clock3, Repeat, CalendarDays, BookOpen, Archive, History, XCircle } from '../components/icons';
import { api } from '../api/client';
import Head from '../components/Head';
import Msg, { fromError, fromResult } from '../components/Msg';
import Status from '../components/Status';
import { BookCover, Empty, Modal, Section, SkeletonCards, Stat, Tabs } from '../components/ui';
import { HistoryTable } from '../components/events';
import { useAuth } from '../components/AuthContext';
import { fmtDate, fmtDateTime, relativeDueLabel, relativeHoldLabel } from '../utils/format';

export { EVENT, HistoryTable } from '../components/events';

export default function MyBooksPage() {
  const { user } = useAuth();
  const [res, setRes] = useState([]);
  const [loans, setLoans] = useState([]);
  const [hist, setHist] = useState([]);
  const [status, setStatus] = useState('loading');
  const [tab, setTab] = useState('active');
  const [ask, setAsk] = useState(null);
  const [busyKey, setBusyKey] = useState(null);
  const [msg, setMsg] = useState(null);

  const load = () => {
    setStatus((s) => (s === 'ready' ? s : 'loading'));
    Promise.all([api('/api/reservations/me'), api('/api/circulation/me/loans'), api('/api/history/me')])
      .then(([a, b, c]) => {
        setRes(a);
        setLoans(b);
        setHist(c);
        setStatus('ready');
      })
      .catch((e) => {
        setMsg(fromError(e));
        setStatus('error');
      });
  };
  useEffect(() => { load(); }, []);

  const cancel = async (id) => {
    if (busyKey) return;
    setBusyKey(`cancel-${id}`);
    setAsk(null);
    try {
      setMsg(fromResult(await api(`/api/reservations/${id}/cancel`, { method: 'POST' })));
    } catch (e) {
      setMsg(fromError(e));
    } finally {
      setBusyKey(null);
      load();
    }
  };

  const renew = async (id) => {
    if (busyKey) return;
    setBusyKey(`renew-${id}`);
    try {
      const r = await api(`/api/circulation/me/loans/${id}/renew`, { method: 'POST' });
      setMsg({ ok: true, message: r.message });
    } catch (e) {
      setMsg(fromError(e));
    } finally {
      setBusyKey(null);
      load();
    }
  };

  const held = res.filter((x) => x.status === 'RESERVED');
  const pastRes = res.filter((x) => x.status !== 'RESERVED');
  const active = loans.filter((l) => l.status !== 'RETURNED');
  const returned = loans.filter((l) => l.status === 'RETURNED');
  const overdue = active.filter((l) => l.overdue || l.status === 'OVERDUE');
  const titleMap = {};
  [...res, ...loans].forEach((x) => {
    if (x.barcode && x.title) titleMap[x.barcode] = x.title;
  });

  return (
    <>
      <Head
        title="Sách của tôi"
        lead="Theo dõi sách đang mượn, phiếu đặt chờ nhận tại quầy và lịch sử giao dịch cá nhân."
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <Stat icon={BookUp} value={status === 'loading' ? '-' : active.length} label="Sách đang mượn" />
        <Stat icon={BookmarkCheck} value={status === 'loading' ? '-' : held.length} label="Phiếu đặt chờ nhận" />
        <Stat icon={AlarmClock} value={status === 'loading' ? '-' : overdue.length} label="Sách quá hạn" warn={overdue.length > 0} />
      </div>

      <Msg m={msg} onClose={() => setMsg(null)} />

      {overdue.length > 0 && (
        <div role="alert" className="mt-5 flex items-start gap-3 rounded-[3px] border border-danger-border bg-danger-bg px-4 py-3.5 text-[14px] text-danger">
          <AlarmClock className="mt-0.5 h-[18px] w-[18px] flex-none" />
          <div>Bạn có <b>{overdue.length}</b> bản sách đã quá hạn trả. Vui lòng hoàn trả tại quầy trước khi đặt mượn sách mới.</div>
        </div>
      )}

      <div className="mt-7">
        <Tabs
          ariaLabel="Mục sách của tôi"
          value={tab}
          onChange={setTab}
          tabs={[
            { value: 'active', label: 'Đang giữ và đang mượn', icon: BookMarkedFallback, count: held.length + active.length },
            { value: 'history', label: 'Đã trả và lịch sử', icon: History, count: returned.length + pastRes.length + hist.length },
          ]}
        />
      </div>

      {status === 'loading' ? (
        <SkeletonCards count={2} />
      ) : tab === 'active' ? (
        <>
          <Section title="Đang giữ chỗ cho bạn" icon={BookmarkCheck} count={held.length} className="mt-2">
            {held.length ? (
              <div className={`grid gap-4 ${held.length > 1 ? 'lg:grid-cols-2' : 'max-w-2xl'}`}>
                {held.map((x) => {
                  const rel = relativeHoldLabel(x.expiresAt);
                  return (
                    <div key={x.reservationId} className="card flex gap-4 border-brass-border p-4">
                      <BookCover id={x.titleId} isbn={x.isbn} title={x.title} size="sm" />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="font-display text-[19px] font-semibold leading-snug text-ink">{x.title}</div>
                            <div className="mt-1 muted">Phiếu <span className="code">{x.code}</span> · Bản <span className="code">{x.barcode}</span></div>
                          </div>
                          <Status s="RESERVED">{x.statusLabel}</Status>
                        </div>
                        <div className="mt-3.5 flex flex-wrap items-center justify-between gap-3">
                          <div className="inline-flex flex-wrap items-center gap-1.5 rounded-[2px] border border-brass-border bg-brass-bg px-2.5 py-1 text-[12px] text-brass tabular">
                            <Clock3 className="h-3.5 w-3.5" />
                            <span>Nhận trước <b>{fmtDateTime(x.expiresAt)}</b></span>
                            {rel && <span className="font-mono text-[11px]">({rel})</span>}
                          </div>
                          <button
                            type="button"
                            disabled={busyKey === `cancel-${x.reservationId}`}
                            className="btn btn-sm"
                            onClick={() => setAsk(x)}
                          >
                            <XCircle className="h-3.5 w-3.5" />
                            {busyKey === `cancel-${x.reservationId}` ? 'Đang hủy...' : 'Hủy phiếu'}
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <Empty
                icon={BookmarkCheck}
                title="Không có phiếu đặt nào đang chờ"
                hint="Bạn có thể tìm tài liệu tại danh mục và gửi yêu cầu giữ chỗ trong 24 giờ."
                action={<Link to="/" className="btn-pri">Tra cứu tài liệu</Link>}
              />
            )}
          </Section>

          <Section title="Sách đang mượn" icon={BookUp} count={active.length}>
            {active.length ? (
              <div className={`grid gap-4 ${active.length > 1 ? 'lg:grid-cols-2' : 'max-w-2xl'}`}>
                {active.map((l) => {
                  const late = l.overdue || l.status === 'OVERDUE';
                  const exhausted = l.renewCount >= l.maxRenewals;
                  const canRenew = !late && !exhausted;
                  const rel = relativeDueLabel(l.dueAt);
                  const disabledReason = late ? 'Quá hạn, cần trả tại quầy' : exhausted ? 'Đã hết lượt gia hạn' : '';
                  return (
                    <div key={l.loanId} className={`card flex gap-4 p-4 ${late ? 'border-danger-border' : ''}`}>
                      <BookCover id={l.titleId} isbn={l.isbn} title={l.title} size="sm" />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="font-display text-[19px] font-semibold leading-snug text-ink">{l.title}</div>
                            <div className="mt-1 muted">Phiếu <span className="code">{l.code}</span> · mượn {fmtDate(l.borrowedAt)}</div>
                          </div>
                          <Status s={late ? 'OVERDUE' : 'ON_LOAN'}>{late ? 'Quá hạn' : l.statusLabel}</Status>
                        </div>
                        <div className="mt-3.5 flex flex-wrap items-center justify-between gap-3">
                          <div className={`inline-flex flex-wrap items-center gap-1.5 rounded-[2px] border px-2.5 py-1 text-[12px] tabular ${
                            late ? 'border-danger-border bg-danger-bg text-danger' : 'border-loan-border bg-loan-bg text-loan'
                          }`}>
                            <CalendarDays className="h-3.5 w-3.5" />
                            <span>Hạn trả <b>{fmtDate(l.dueAt)}</b></span>
                            {rel && <span className="font-mono text-[11px]">({rel})</span>}
                          </div>
                          <div className="flex flex-col items-end gap-1">
                            <div className="flex items-center gap-2.5">
                              <span className="font-mono text-[12px] text-ink-muted tabular" title="Số lần đã gia hạn">
                                {l.renewCount}/{l.maxRenewals} lần
                              </span>
                              <button
                                type="button"
                                className="btn btn-sm"
                                disabled={!canRenew || busyKey === `renew-${l.loanId}`}
                                onClick={() => renew(l.loanId)}
                              >
                                <Repeat className="h-3.5 w-3.5" />
                                {busyKey === `renew-${l.loanId}` ? 'Đang gia hạn...' : 'Gia hạn'}
                              </button>
                            </div>
                            {disabledReason && <span className="text-[11px] text-ink-muted">{disabledReason}</span>}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <Empty
                icon={BookOpen}
                title="Bạn chưa mượn cuốn nào"
                hint="Sách mượn tại quầy sẽ xuất hiện tại đây kèm hạn trả và nút gia hạn."
                action={<Link to="/" className="btn">Tra cứu tài liệu</Link>}
              />
            )}
          </Section>
        </>
      ) : (
        <>
          {(returned.length > 0 || pastRes.length > 0) && (
            <Section title="Phiếu đã hoàn tất" icon={Archive} className="mt-2">
              <div className="table-wrap scroll-cue">
                <table className="w-full min-w-[540px]">
                  <thead>
                    <tr><th>Mã phiếu</th><th>Đầu sách</th><th>Ngày</th><th>Trạng thái</th></tr>
                  </thead>
                  <tbody>
                    {returned.map((l) => (
                      <tr key={`l-${l.loanId}`}>
                        <td><span className="code">{l.code}</span></td>
                        <td className="font-medium text-ink">{l.title}</td>
                        <td className="text-ink-secondary tabular">Mượn {fmtDate(l.borrowedAt)}</td>
                        <td><Status s="RETURNED">{l.statusLabel}</Status></td>
                      </tr>
                    ))}
                    {pastRes.map((x) => (
                      <tr key={`r-${x.reservationId}`}>
                        <td><span className="code">{x.code}</span></td>
                        <td className="font-medium text-ink">{x.title}</td>
                        <td className="text-ink-secondary tabular">Đặt {fmtDateTime(x.reservedAt)}</td>
                        <td><Status s={x.status}>{x.statusLabel}</Status></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Section>
          )}

          <Section title="Nhật ký giao dịch cá nhân" icon={History}>
            <HistoryTable rows={hist} showReader={false} titleMap={titleMap} selfUsername={user?.username} />
          </Section>
        </>
      )}

      {ask && (
        <Modal
          title="Xác nhận hủy phiếu đặt mượn"
          onClose={() => setAsk(null)}
          footer={
            <>
              <button type="button" className="btn" onClick={() => setAsk(null)}>Giữ lại phiếu</button>
              <button type="button" className="btn-danger" onClick={() => cancel(ask.reservationId)}>Hủy phiếu đặt</button>
            </>
          }
        >
          <p className="text-[14px] text-ink">Bạn có chắc muốn hủy phiếu <span className="code">{ask.code}</span> cho đầu sách <b>{ask.title}</b>?</p>
          <p className="mt-2 text-[13px] text-ink-secondary">Sau khi hủy, bản sách sẽ được chuyển về trạng thái Sẵn sàng.</p>
        </Modal>
      )}
    </>
  );
}

const BookMarkedFallback = BookmarkCheck;
