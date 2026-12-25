import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookUp, BookmarkCheck, AlarmClock, Clock3, Repeat, CalendarDays, Search, Archive, History, XCircle } from 'lucide-react';
import { api } from '../api/client';
import Head from '../components/Head';
import Msg, { fromError, fromResult } from '../components/Msg';
import Status from '../components/Status';
import { BookCover, Empty, Section, Stat } from '../components/ui';
import { HistoryTable } from '../components/events';

export { EVENT, HistoryTable } from '../components/events';

// Sách của tôi: phiếu đặt (hủy, BR 07), sách đang mượn và gia hạn (UC-06), lịch sử cá nhân (UC-08)
export default function MyBooksPage() {
  const [res, setRes] = useState([]);
  const [loans, setLoans] = useState([]);
  const [hist, setHist] = useState([]);
  const [ask, setAsk] = useState(null);
  const [msg, setMsg] = useState(null);

  const load = () => Promise.all([api('/api/reservations/me'), api('/api/circulation/me/loans'), api('/api/history/me')])
    .then(([a, b, c]) => { setRes(a); setLoans(b); setHist(c); }).catch((e) => setMsg(fromError(e)));
  useEffect(() => { load(); }, []);

  const cancel = async (id) => {
    setAsk(null);
    try { setMsg(fromResult(await api(`/api/reservations/${id}/cancel`, { method: 'POST' }))); }
    catch (e) { setMsg(fromError(e)); }
    load();
  };
  const renew = async (id) => {
    try { const r = await api(`/api/circulation/me/loans/${id}/renew`, { method: 'POST' }); setMsg({ ok: true, message: r.message }); }
    catch (e) { setMsg(fromError(e)); }
    load();
  };

  const held = res.filter((x) => x.status === 'RESERVED');
  const pastRes = res.filter((x) => x.status !== 'RESERVED');
  const active = loans.filter((l) => l.status !== 'RETURNED');
  const returned = loans.filter((l) => l.status === 'RETURNED');
  const overdue = active.filter((l) => l.overdue || l.status === 'OVERDUE');

  return (
    <>
      <Head title="Sách của tôi" lead="Sách bạn đang mượn, phiếu đặt đang chờ nhận và lịch sử giao dịch." />
      <div className="grid gap-4 sm:grid-cols-3">
        <Stat icon={BookUp} value={active.length} label="Sách đang mượn" tone="sky" />
        <Stat icon={BookmarkCheck} value={held.length} label="Phiếu đặt chờ nhận" tone="amber" />
        <Stat icon={AlarmClock} value={overdue.length} label="Sách quá hạn" tone={overdue.length ? 'red' : 'gray'} warn={overdue.length > 0} />
      </div>
      <Msg m={msg} onClose={() => setMsg(null)} />

      {overdue.length > 0 && (
        <div className="mt-6 flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 px-4 py-3.5 text-red-900">
          <AlarmClock className="mt-0.5 h-5 w-5 flex-none text-red-600" />
          <div>Bạn có <b>{overdue.length}</b> cuốn đã quá hạn trả. Vui lòng mang trả tại quầy trước khi đặt mượn sách mới.</div>
        </div>
      )}

      <Section title="Đang giữ chỗ cho bạn" icon={BookmarkCheck} count={held.length}>
        {held.length ? (
          <div className="grid gap-4 lg:grid-cols-2">{held.map((x) => (
            <div key={x.reservationId} className="card flex gap-4 border-amber-200 p-4">
              <BookCover id={x.titleId} title={x.title} size="sm" />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div><div className="font-display text-lg font-bold leading-snug">{x.title}</div><div className="muted">Phiếu <span className="code">{x.code}</span> · Bản <span className="code">{x.barcode}</span></div></div>
                  <Status s="RESERVED">{x.statusLabel}</Status>
                </div>
                <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2 rounded-lg bg-amber-50 px-3 py-1.5 text-sm text-amber-900"><Clock3 className="h-4 w-4" />Nhận sách trước <b>{x.expiresAt}</b></div>
                  {ask === x.reservationId
                    ? <span className="flex gap-2"><button className="btn-danger btn-sm" onClick={() => cancel(x.reservationId)}>Chắc chắn hủy</button><button className="btn btn-sm" onClick={() => setAsk(null)}>Không</button></span>
                    : <button className="btn btn-sm" onClick={() => setAsk(x.reservationId)}><XCircle className="h-4 w-4" />Hủy phiếu</button>}
                </div>
              </div>
            </div>))}
          </div>
        ) : <Empty icon={BookmarkCheck} title="Không có phiếu đặt nào đang chờ" hint={<>Tìm sách ở trang <Link to="/" className="font-semibold text-brand-dark underline">Tra cứu</Link> rồi bấm Đặt mượn.</>} />}
      </Section>

      <Section title="Sách đang mượn" icon={BookUp} count={active.length}>
        {active.length ? (
          <div className="grid gap-4 lg:grid-cols-2">{active.map((l) => {
            const late = l.overdue || l.status === 'OVERDUE';
            const canRenew = l.renewCount < l.maxRenewals;
            return (
              <div key={l.loanId} className={`card flex gap-4 p-4 ${late ? 'border-red-200' : ''}`}>
                <BookCover id={l.titleId} title={l.title} size="sm" />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div><div className="font-display text-lg font-bold leading-snug">{l.title}</div><div className="muted">Phiếu <span className="code">{l.code}</span> · mượn ngày {l.borrowedAt}</div></div>
                    <Status s={late ? 'OVERDUE' : 'ON_LOAN'}>{late ? 'Quá hạn' : l.statusLabel}</Status>
                  </div>
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                    <div className={`flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm ${late ? 'bg-red-50 text-red-800' : 'bg-sky-50 text-sky-900'}`}><CalendarDays className="h-4 w-4" />Hạn trả <b>{l.dueAt}</b></div>
                    <div className="flex items-center gap-2">
                      <span className="muted" title="Số lần đã gia hạn">Gia hạn {l.renewCount}/{l.maxRenewals}</span>
                      <button className="btn btn-sm" disabled={!canRenew} onClick={() => renew(l.loanId)}><Repeat className="h-4 w-4" />Gia hạn</button>
                    </div>
                  </div>
                </div>
              </div>);
          })}</div>
        ) : <Empty icon={Search} title="Bạn chưa mượn cuốn nào" hint="Sách mượn tại quầy sẽ hiện ở đây cùng hạn trả." />}
      </Section>

      {(returned.length > 0 || pastRes.length > 0) && (
        <Section title="Đã trả và phiếu cũ" icon={Archive}>
          <div className="table-wrap"><table className="w-full text-[15px]">
            <thead><tr><th>Mã phiếu</th><th>Đầu sách</th><th>Ngày</th><th>Trạng thái</th></tr></thead>
            <tbody>
              {returned.map((l) => <tr key={'l' + l.loanId}><td><span className="code">{l.code}</span></td><td>{l.title}</td><td className="text-gray-600">Mượn {l.borrowedAt}</td><td><Status s="RETURNED">{l.statusLabel}</Status></td></tr>)}
              {pastRes.map((x) => <tr key={'r' + x.reservationId}><td><span className="code">{x.code}</span></td><td>{x.title}</td><td className="text-gray-600">Đặt {x.reservedAt}</td><td><Status s={x.status}>{x.statusLabel}</Status></td></tr>)}
            </tbody></table></div>
        </Section>
      )}

      <Section title="Lịch sử của tôi" icon={History}>
        <HistoryTable rows={hist} showReader={false} />
      </Section>
    </>
  );
}
