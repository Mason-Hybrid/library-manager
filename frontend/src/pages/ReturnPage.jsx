import { useEffect, useState } from 'react';
import { ScanLine, CheckCircle2, AlertOctagon, HelpCircle, Repeat, BookUp, AlarmClock, CalendarDays, Search } from 'lucide-react';
import { api } from '../api/client';
import Head from '../components/Head';
import Msg, { fromError } from '../components/Msg';
import Status from '../components/Status';
import { Avatar, BookCover, Empty, Segmented, Stat } from '../components/ui';

const COND = [
  { value: 'AVAILABLE', label: 'Bình thường', icon: CheckCircle2, active: 'text-emerald-700' },
  { value: 'DAMAGED', label: 'Hư hỏng', icon: AlertOctagon, active: 'text-orange-700' },
  { value: 'LOST', label: 'Mất', icon: HelpCircle, active: 'text-red-700' },
];

// UC-05: Ghi nhận trả sách; UC-06: gia hạn tại quầy
export default function ReturnPage() {
  const [bc, setBc] = useState('');
  const [cond, setCond] = useState('AVAILABLE');
  const [msg, setMsg] = useState(null);
  const [loans, setLoans] = useState([]);
  const [filter, setFilter] = useState('');

  const load = () => api('/api/circulation/loans/active').then(setLoans).catch((e) => setMsg(fromError(e)));
  useEffect(() => { load(); }, []);

  const submit = async (e) => {
    e.preventDefault();
    try { const r = await api('/api/circulation/returns', { method: 'POST', body: { barcode: bc, condition: cond } }); setMsg({ ok: true, message: r.message }); setBc(''); setCond('AVAILABLE'); }
    catch (ex) { setMsg(fromError(ex)); }
    load();
  };
  const renew = async (id) => {
    try { const r = await api(`/api/circulation/loans/${id}/renew`, { method: 'POST' }); setMsg({ ok: true, message: r.message }); }
    catch (e) { setMsg(fromError(e)); }
    load();
  };
  const current = loans.find((l) => l.barcode === bc.trim().toUpperCase());
  const over = loans.filter((l) => l.overdue);
  const k = filter.trim().toLowerCase();
  const shown = loans.filter((l) => !k || [l.barcode, l.title, l.readerCode, l.readerName, l.code].some((f) => f?.toLowerCase().includes(k)));

  return (
    <>
      <Head title="Trả sách và gia hạn" lead="Quét mã bản sách, chọn tình trạng khi nhận lại rồi xác nhận. Gia hạn theo quy định hiện hành, trừ khi đầu sách đang có người đặt." />
      <div className="grid items-start gap-6 lg:grid-cols-[1.4fr_1fr]">
        <form className="card p-6" onSubmit={submit}>
          <div className="section-title"><ScanLine className="h-5 w-5 text-brand" />Ghi nhận trả</div>
          <label htmlFor="rbc">Mã bản sách</label>
          <div className="relative">
            <ScanLine className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" />
            <input id="rbc" className="input h-12 pl-10 text-lg" value={bc} onChange={(e) => setBc(e.target.value)} placeholder="Quét hoặc nhập mã, ví dụ BS0301" />
          </div>
          {current && (
            <div className={`fade-in mt-3 flex items-center gap-3 rounded-xl p-3 ring-1 ${current.overdue ? 'bg-red-50 ring-red-200' : 'bg-brand-mist/60 ring-emerald-100'}`}>
              <BookCover id={current.titleId} title={current.title} size="sm" />
              <div className="min-w-0 flex-1">
                <div className="font-semibold">{current.title}</div>
                <div className="text-sm text-gray-600">{current.readerName} ({current.readerCode}) · phiếu {current.code}</div>
                <div className="text-sm text-gray-600">Hạn trả {current.dueAt} {current.overdue && <Status s="OVERDUE">Quá hạn</Status>}</div>
              </div>
            </div>
          )}
          <div className="mt-4"><span className="mb-1.5 block text-sm font-medium text-gray-600">Tình trạng sau khi trả</span><Segmented value={cond} onChange={setCond} options={COND} /></div>
          <button className="btn-pri mt-5 h-12 w-full text-base" type="submit" disabled={!bc.trim()}><CheckCircle2 className="h-5 w-5" />Xác nhận trả sách</button>
        </form>
        <div className="grid gap-4">
          <Stat icon={BookUp} value={loans.length} label="Bản đang cho mượn" tone="sky" />
          <Stat icon={AlarmClock} value={over.length} label="Phiếu quá hạn" tone={over.length ? 'red' : 'gray'} warn={over.length > 0} />
        </div>
      </div>
      <Msg m={msg} onClose={() => setMsg(null)} />

      <div className="mb-3 mt-8 flex flex-wrap items-end justify-between gap-3">
        <h3 className="text-xl">Đang cho mượn</h3>
        <div className="relative w-full max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input className="input pl-9" aria-label="Lọc danh sách" placeholder="Lọc theo mã, tên sách, độc giả" value={filter} onChange={(e) => setFilter(e.target.value)} />
        </div>
      </div>
      {shown.length ? (
        <div className="table-wrap"><table className="w-full">
          <thead><tr><th>Bản sách</th><th>Đầu sách</th><th>Độc giả</th><th>Hạn trả</th><th>Gia hạn</th></tr></thead>
          <tbody>{shown.map((l) => (
            <tr key={l.loanId} className={l.overdue ? 'bg-red-50/50' : ''}>
              <td><button className="code transition hover:bg-brand hover:text-white" title="Chọn để trả" onClick={() => setBc(l.barcode)}>{l.barcode}</button></td>
              <td className="font-medium">{l.title}</td>
              <td><div className="flex items-center gap-2"><Avatar name={l.readerName} id={l.readerCode} size={8} /><div><div className="text-sm font-medium">{l.readerName}</div><div className="text-xs text-gray-500">{l.readerCode}</div></div></div></td>
              <td className="whitespace-nowrap"><span className="inline-flex items-center gap-1.5"><CalendarDays className="h-4 w-4 text-gray-400" />{l.dueAt}</span> {l.overdue && <Status s="OVERDUE">Quá hạn</Status>}</td>
              <td className="whitespace-nowrap"><span className="mr-2 text-sm text-gray-500">{l.renewCount}/{l.maxRenewals}</span>
                <button className="btn btn-sm" disabled={l.renewCount >= l.maxRenewals} onClick={() => renew(l.loanId)}><Repeat className="h-4 w-4" />Gia hạn</button></td>
            </tr>))}
          </tbody></table></div>
      ) : <Empty icon={BookUp} title={loans.length ? 'Không có phiếu khớp bộ lọc' : 'Không có sách nào đang cho mượn'} />}
    </>
  );
}
