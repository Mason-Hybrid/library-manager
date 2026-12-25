import { useRef, useState } from 'react';
import { ScanLine, UserSearch, X, RotateCcw, CheckCircle2, BookmarkCheck, CalendarDays, Plus, PackageOpen } from 'lucide-react';
import { api } from '../api/client';
import Head from '../components/Head';
import Msg, { fromError, fromResult } from '../components/Msg';
import Status from '../components/Status';
import { Avatar, BookCover, Empty } from '../components/ui';

const Step = ({ n, title, done }) => (
  <div className="section-title">
    <span className={`flex h-7 w-7 items-center justify-center rounded-full text-sm text-white ${done ? 'bg-brand' : 'bg-gray-800'}`}>{done ? <CheckCircle2 className="h-4 w-4" /> : n}</span>{title}
  </div>
);

// UC-04: Lập phiếu mượn tại quầy (BR 01 – BR 07)
export default function CounterLoanPage() {
  const [code, setCode] = useState('');
  const [desk, setDesk] = useState(null);
  const [items, setItems] = useState([]);
  const [barcode, setBarcode] = useState('');
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);
  const bcRef = useRef(null);

  const refs = (list) => list.map((i) => ({ copyId: i.copyId, reservationId: i.reservationId }));

  const loadReader = async (c = code) => {
    setItems([]); setDesk(null);
    try { setDesk(await api(`/api/circulation/readers/${encodeURIComponent(c.trim() || ' ')}`)); setMsg(null); setTimeout(() => bcRef.current?.focus()); }
    catch (e) { setMsg(fromError(e)); }
  };

  const add = async (bc) => {
    try {
      const it = await api('/api/circulation/items', { method: 'POST', body: { readerId: desk.readerId, items: refs(items), barcode: bc } });
      setItems([...items, it]); setBarcode(''); setMsg(null);
    } catch (e) { setMsg(fromError(e)); }
    bcRef.current?.focus();
  };

  const confirm = async () => {
    if (!desk || !items.length) { setMsg({ ok: false, message: 'Vui lòng thêm ít nhất 01 bản sách hợp lệ trước khi xác nhận.' }); return; }
    setBusy(true);
    try {
      setMsg(fromResult(await api('/api/circulation/loans', { method: 'POST', body: { readerId: desk.readerId, items: refs(items) } })));
      setItems([]);
      setDesk(await api(`/api/circulation/readers/${encodeURIComponent(desk.readerCode)}`).catch(() => desk));
    } catch (e) { setMsg(fromError(e)); }
    finally { setBusy(false); }
  };
  const reset = () => { setDesk(null); setItems([]); setCode(''); setMsg(null); };

  // Hạn mức còn lại tính lại theo danh sách chờ
  const remaining = (q) => {
    const inList = items.filter((i) => i.docTypeLabel === q.label);
    const fromHeld = inList.filter((i) => i.reservationId).length;   // phiếu đặt đã tính trong hạn mức
    return Math.max(0, q.remaining - inList.length + fromHeld);
  };

  return (
    <>
      <Head title="Lập phiếu mượn tại quầy" lead="Tìm độc giả, quét hoặc nhập mã bản sách, rồi xác nhận. Cả lượt được lưu cùng lúc; có lỗi thì không bản nào bị ghi."
        actions={desk && <button className="btn" onClick={reset}><RotateCcw className="h-4 w-4" />Lượt mới</button>} />
      <Msg m={msg} onClose={() => setMsg(null)} />
      <div className="grid items-start gap-6 lg:grid-cols-[1fr_1.15fr]">
        <div className="card p-6">
          <Step n={1} title="Độc giả" done={!!desk} />
          <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); loadReader(); }}>
            <div className="relative flex-1">
              <UserSearch className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" />
              <label htmlFor="rc" className="sr-only">Mã độc giả</label>
              <input id="rc" className="input h-12 pl-10 text-lg" placeholder="Mã độc giả, ví dụ SV001" value={code} onChange={(e) => setCode(e.target.value)} />
            </div>
            <button className="btn-pri h-12" type="submit">Kiểm tra</button>
          </form>
          {desk ? (
            <div className="fade-in mt-5">
              <div className="flex items-center gap-4 rounded-2xl bg-gradient-to-br from-brand-mist to-white p-4 ring-1 ring-emerald-100">
                <Avatar name={desk.fullName} id={desk.readerCode} size={14} />
                <div className="min-w-0 flex-1">
                  <div className="font-display text-xl font-bold">{desk.fullName}</div>
                  <div className="muted">{desk.readerCode} · {desk.groupLabel}</div>
                </div>
                <div className="text-right"><Status s="OK">Thẻ hoạt động</Status><div className="mt-1 text-xs text-gray-500">đến {new Date(desk.cardExpiry).toLocaleDateString('vi-VN')}</div></div>
              </div>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {desk.quotas.map((q) => {
                  const left = remaining(q);
                  const used = q.max - left;
                  return (
                    <div key={q.label} className="rounded-xl border border-gray-200 p-3">
                      <div className="flex items-baseline justify-between text-sm"><span className="font-semibold">{q.label}</span><span className="text-gray-500">còn <b className="font-display text-base text-ink">{left}</b>/{q.max}</span></div>
                      <div className="mt-2 h-2 overflow-hidden rounded-full bg-gray-100"><div className={`h-full rounded-full ${left ? 'bg-brand' : 'bg-red-400'}`} style={{ width: `${(used / Math.max(q.max, 1)) * 100}%` }} /></div>
                      <div className="mt-1 text-xs text-gray-400">đã dùng {used} cuốn</div>
                    </div>);
                })}
              </div>
              <h4 className="mb-2 mt-5 flex items-center gap-2 font-display font-bold"><BookmarkCheck className="h-4 w-4 text-amber-600" />Phiếu đặt đang giữ chỗ</h4>
              <ul className="space-y-2">{desk.held.map((h) => {
                const chosen = items.some((i) => i.copyId === h.copyId);
                return (
                  <li key={h.reservationId} className="flex items-center gap-3 rounded-xl border border-amber-200 bg-amber-50/50 p-3">
                    <BookCover id={h.titleId} title={h.title} size="sm" />
                    <div className="min-w-0 flex-1"><div className="font-semibold leading-snug">{h.title}</div><div className="text-xs text-gray-500"><span className="code">{h.barcode}</span> · phiếu {h.code} · hạn nhận {h.expiresAt}</div></div>
                    <button className={chosen ? 'btn btn-sm' : 'btn-pri btn-sm'} disabled={chosen} onClick={() => add(h.barcode)}>{chosen ? 'Đã chọn' : <><Plus className="h-4 w-4" />Chọn</>}</button>
                  </li>);
              })}
                {!desk.held.length && <li className="rounded-xl bg-gray-50 px-3 py-2.5 text-sm text-gray-500">Độc giả không có phiếu đặt nào.</li>}
              </ul>
            </div>
          ) : (
            <Empty className="mt-5" icon={UserSearch} title="Chưa chọn độc giả" hint="Nhập mã trên thẻ thư viện. Hệ thống kiểm tra thẻ, sách quá hạn và hạn mức còn lại." />
          )}
        </div>

        <div className="card p-6 lg:sticky lg:top-6">
          <Step n={2} title="Bản sách cho lượt mượn" done={items.length > 0} />
          <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); add(barcode); }}>
            <div className="relative flex-1">
              <ScanLine className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" />
              <label htmlFor="bc" className="sr-only">Mã bản sách</label>
              <input id="bc" ref={bcRef} className="input h-12 pl-10 text-lg" placeholder={desk ? 'Quét hoặc nhập mã bản sách' : 'Chọn độc giả trước'} disabled={!desk} value={barcode} onChange={(e) => setBarcode(e.target.value)} />
            </div>
            <button className="btn h-12" type="submit" disabled={!desk}><Plus className="h-4 w-4" />Thêm</button>
          </form>
          <div className="mb-2 mt-5 flex items-center justify-between"><h4 className="font-display font-bold">Danh sách chờ lập phiếu</h4><span className="muted">{items.length} bản</span></div>
          {items.length ? (
            <ul className="space-y-2">{items.map((i) => (
              <li key={i.copyId} className="fade-in flex items-center gap-3 rounded-xl border border-gray-200 p-3">
                <BookCover id={i.titleId} title={i.title} size="sm" />
                <div className="min-w-0 flex-1">
                  <div className="font-semibold leading-snug">{i.title}</div>
                  <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-gray-500">
                    <span className="code">{i.barcode}</span><span>{i.docTypeLabel}</span>
                    <span className="inline-flex items-center gap-1"><CalendarDays className="h-3.5 w-3.5" />hạn trả {i.expectedDue}</span>
                    {i.reservationCode && <span className="pill bg-amber-50 text-amber-700">từ phiếu {i.reservationCode}</span>}
                  </div>
                </div>
                <button className="btn-icon" aria-label={`Gỡ ${i.barcode}`} title="Gỡ khỏi danh sách" onClick={() => { setItems(items.filter((x) => x.copyId !== i.copyId)); setMsg(null); }}><X className="h-5 w-5" /></button>
              </li>))}
            </ul>
          ) : (
            <div className="flex items-center gap-3 rounded-xl border border-dashed border-gray-300 px-4 py-6 text-sm text-gray-500"><PackageOpen className="h-6 w-6 text-gray-300" />Chưa có bản sách nào trong lượt này.</div>
          )}
          <button className="btn-pri mt-5 h-12 w-full text-base" disabled={busy} onClick={confirm}>
            <CheckCircle2 className="h-5 w-5" />{busy ? 'Đang lưu…' : items.length ? `Xác nhận lập phiếu (${items.length} bản)` : 'Xác nhận lập phiếu mượn'}
          </button>
        </div>
      </div>
    </>
  );
}
