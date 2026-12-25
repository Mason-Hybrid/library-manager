import { useEffect, useState } from 'react';
import { CheckCircle2, AlertTriangle, AlarmClock, History, Scale, Search } from 'lucide-react';
import { api } from '../api/client';
import Head from '../components/Head';
import Msg, { fromError } from '../components/Msg';
import Status from '../components/Status';
import { Avatar, Section, StackBar } from '../components/ui';
import { HistoryTable } from '../components/events';

const LEGEND = [['bg-brand', 'Sẵn sàng'], ['bg-amber-400', 'Đang giữ chỗ'], ['bg-sky-500', 'Đang mượn']];

// UC-08: Lịch sử giao dịch, quá hạn, đối soát
export default function HistoryPage() {
  const [rec, setRec] = useState([]);
  const [loans, setLoans] = useState([]);
  const [hist, setHist] = useState([]);
  const [q, setQ] = useState('');
  const [msg, setMsg] = useState(null);

  useEffect(() => {
    Promise.all([api('/api/circulation/reconcile'), api('/api/circulation/loans/active')])
      .then(([a, b]) => { setRec(a); setLoans(b); }).catch((e) => setMsg(fromError(e)));
  }, []);
  useEffect(() => {
    const t = setTimeout(() => api(`/api/history?q=${encodeURIComponent(q)}`).then(setHist).catch((e) => setMsg(fromError(e))), 200);
    return () => clearTimeout(t);
  }, [q]);
  const over = loans.filter((l) => l.overdue);
  const bad = rec.filter((r) => !r.ok);

  return (
    <>
      <Head title="Lịch sử và đối soát" lead="Lịch sử chỉ được thêm, không sửa hay xóa. Đối soát kiểm tra số bản sách khớp với phiếu đặt và phiếu mượn đang mở." />
      <Msg m={msg} />
      <div className={`flex items-center gap-3 rounded-2xl border px-5 py-4 ${bad.length ? 'border-red-200 bg-red-50 text-red-800' : 'border-emerald-200 bg-emerald-50 text-emerald-800'}`}>
        {bad.length ? <AlertTriangle className="h-6 w-6 flex-none" /> : <CheckCircle2 className="h-6 w-6 flex-none" />}
        <div><div className="font-display text-lg font-bold">{bad.length ? `Lệch số liệu ở ${bad.length} đầu sách` : 'Số liệu khớp ở mọi đầu sách'}</div>
          <div className="text-sm opacity-80">Đã kiểm tra {rec.length} đầu sách · mỗi bản sách chỉ gắn tối đa một phiếu còn hiệu lực</div></div>
      </div>

      <Section title="Đối soát theo đầu sách" icon={Scale} action={<div className="flex flex-wrap gap-3 text-xs text-gray-500">{LEGEND.map(([c, l]) => <span key={l} className="flex items-center gap-1.5"><span className={`h-2.5 w-2.5 rounded-sm ${c}`} />{l}</span>)}</div>}>
        <div className="table-wrap"><table className="w-full">
          <thead><tr><th>Đầu sách</th><th className="w-1/3">Phân bổ bản sách</th><th>Sẵn sàng</th><th>Giữ chỗ</th><th>Đang mượn</th><th>Tổng</th><th>Kết quả</th></tr></thead>
          <tbody>{rec.map((r) => (
            <tr key={r.titleId} className={r.ok ? '' : 'bg-red-50/50'}><td className="font-medium">{r.title}</td>
              <td><StackBar total={r.valid} parts={[{ n: r.available, cls: 'bg-brand', label: 'Sẵn sàng' }, { n: r.reserved, cls: 'bg-amber-400', label: 'Đang giữ chỗ' }, { n: r.borrowed, cls: 'bg-sky-500', label: 'Đang mượn' }]} /></td>
              <td>{r.available}</td><td>{r.reserved}</td><td>{r.borrowed}</td><td className="font-semibold">{r.valid}</td>
              <td>{r.ok ? <Status s="OK">Khớp</Status> : <Status s="BAD">Lệch</Status>}</td></tr>))}
          </tbody></table></div>
      </Section>

      <Section title="Đang quá hạn" icon={AlarmClock} count={over.length}>
        {over.length ? (
          <div className="grid gap-3 md:grid-cols-2">{over.map((l) => (
            <div key={l.loanId} className="card flex items-center gap-3 border-red-200 p-4">
              <Avatar name={l.readerName} id={l.readerCode} />
              <div className="min-w-0 flex-1"><div className="font-semibold">{l.title}</div><div className="muted">{l.readerName} ({l.readerCode}) · phiếu {l.code}</div></div>
              <span className="pill bg-red-50 text-red-700 ring-1 ring-inset ring-red-600/20">hạn {l.dueAt}</span>
            </div>))}
          </div>
        ) : <div className="flex items-center gap-2 rounded-2xl bg-white px-4 py-3 text-sm text-gray-500 ring-1 ring-gray-200"><CheckCircle2 className="h-4 w-4 text-emerald-600" />Không có phiếu quá hạn.</div>}
      </Section>

      <Section title="Lịch sử giao dịch" icon={History} action={
        <div className="relative w-full max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input id="hq" className="input pl-9" aria-label="Lọc lịch sử" placeholder="Mã độc giả, mã bản sách, mã phiếu" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>}>
        <HistoryTable rows={hist} />
      </Section>
    </>
  );
}
