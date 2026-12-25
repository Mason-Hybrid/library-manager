import { useEffect, useState } from 'react';
import { Plus, Pencil, ChevronDown, Search, BookPlus, SearchX } from 'lucide-react';
import { api } from '../api/client';
import Head from '../components/Head';
import Msg, { fromError } from '../components/Msg';
import Status from '../components/Status';
import { BookCover, Empty, Modal, StackBar } from '../components/ui';

const DOC = { TEXTBOOK: 'Giáo trình', REFERENCE: 'Tham khảo' };
const USAGE = { BORROWABLE: 'Cho mượn về', READ_ONLY: 'Chỉ đọc tại chỗ' };
const EMPTY = { titleId: '', isbn: '', title: '', authors: '', publisher: '', publishYear: '', docType: 'TEXTBOOK', active: true };
const BAR = [['AVAILABLE', 'bg-brand', 'Sẵn sàng'], ['RESERVED', 'bg-amber-400', 'Đang giữ chỗ'], ['BORROWED', 'bg-sky-500', 'Đang mượn'], ['DAMAGED', 'bg-orange-400', 'Hư hỏng'], ['LOST', 'bg-red-400', 'Mất']];

// UC-02: Quản lý đầu sách, bản sách, vị trí. Bản sách đã giao dịch không xóa mà đổi trạng thái.
export default function CatalogManagePage() {
  const [q, setQ] = useState('');
  const [rows, setRows] = useState([]);
  const [locs, setLocs] = useState([]);
  const [open, setOpen] = useState(null);
  const [edit, setEdit] = useState(null);      // { data, isNew }
  const [copy, setCopy] = useState({ barcode: '', locationId: 'L1', usageMode: 'BORROWABLE' });
  const [msg, setMsg] = useState(null);

  const load = () => api(`/api/catalog/titles?q=${encodeURIComponent(q)}`).then(setRows).catch((e) => setMsg(fromError(e)));
  useEffect(() => { api('/api/catalog/locations').then(setLocs); }, []);
  useEffect(() => { const t = setTimeout(load, 200); return () => clearTimeout(t); }, [q]);

  const run = async (fn, ok) => { try { await fn(); setMsg({ ok: true, message: ok }); load(); return true; } catch (e) { setMsg(fromError(e)); return false; } };
  const saveTitle = async () => {
    const d = { ...edit.data, publishYear: edit.data.publishYear ? +edit.data.publishYear : null };
    const ok = await run(() => edit.isNew ? api('/api/catalog/titles', { method: 'POST', body: d }) : api(`/api/catalog/titles/${d.titleId}`, { method: 'PUT', body: d }),
      `Đã lưu đầu sách ${d.titleId.toUpperCase()}.`);
    if (ok) setEdit(null);
  };
  const addCopy = (tid) => run(() => api(`/api/catalog/titles/${tid}/copies`, { method: 'POST', body: copy }), `Đã thêm bản sách ${copy.barcode.toUpperCase()}.`)
    .then((ok) => ok && setCopy({ ...copy, barcode: '' }));
  const updateCopy = (c, patch) => run(() => api(`/api/catalog/copies/${c.copyId}`, { method: 'PUT', body: { locationId: c.locationId, usageMode: c.usageMode, status: c.status, ...patch } }),
    `Đã cập nhật bản sách ${c.barcode}.`);
  const f = (k) => ({ id: 'f-' + k, value: edit.data[k] ?? '', onChange: (e) => setEdit({ ...edit, data: { ...edit.data, [k]: e.target.value } }) });
  const locLabel = (l) => `${l.room} · giá ${l.shelfCode}`;

  return (
    <>
      <Head title="Sách và bản sách" lead="Thêm, sửa đầu sách; thêm bản sách, đổi vị trí và chế độ sử dụng; ghi nhận hư hỏng hoặc mất. Không có thao tác xóa để lịch sử không bị đứt."
        actions={<button className="btn-pri" onClick={() => setEdit({ isNew: true, data: { ...EMPTY } })}><BookPlus className="h-4 w-4" />Thêm đầu sách</button>} />
      <div className="relative max-w-xl">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" />
        <input id="mq" className="input h-12 pl-10" aria-label="Tìm đầu sách" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm theo tên sách, tác giả hoặc mã sách" />
      </div>
      <Msg m={msg} onClose={() => setMsg(null)} />

      {edit && (
        <Modal title={edit.isNew ? 'Thêm đầu sách' : `Sửa đầu sách ${edit.data.titleId}`} onClose={() => setEdit(null)} wide
          footer={<><button className="btn" onClick={() => setEdit(null)}>Hủy</button><button className="btn-pri" onClick={saveTitle}>Lưu đầu sách</button></>}>
          <div className="grid gap-4 sm:grid-cols-2">
            <div><label htmlFor="f-titleId">Mã sách</label><input className="input" disabled={!edit.isNew} {...f('titleId')} /></div>
            <div><label htmlFor="f-docType">Loại tài liệu</label><select className="input" {...f('docType')}><option value="TEXTBOOK">Giáo trình</option><option value="REFERENCE">Tham khảo</option></select></div>
            <div className="sm:col-span-2"><label htmlFor="f-title">Tên sách</label><input className="input" {...f('title')} /></div>
            <div className="sm:col-span-2"><label htmlFor="f-authors">Tác giả</label><input className="input" {...f('authors')} /></div>
            <div><label htmlFor="f-isbn">ISBN</label><input className="input" {...f('isbn')} /></div>
            <div><label htmlFor="f-publisher">Nhà xuất bản</label><input className="input" {...f('publisher')} /></div>
            <div><label htmlFor="f-publishYear">Năm xuất bản</label><input type="number" className="input" {...f('publishYear')} /></div>
            <label className="mt-6 flex items-center gap-2 text-base text-ink"><input type="checkbox" className="h-5 w-5 accent-[#00a862]" checked={edit.data.active} onChange={(e) => setEdit({ ...edit, data: { ...edit.data, active: e.target.checked } })} />Đang lưu hành</label>
          </div>
        </Modal>
      )}

      <div className="mt-5 space-y-3">{rows.map((r) => {
        const t = r.title;
        const n = (s) => r.copies.filter((c) => c.copy.status === s).length;
        const isOpen = open === t.titleId;
        return (
          <div key={t.titleId} className={`card p-0 transition ${isOpen ? 'ring-2 ring-brand/30' : ''}`}>
            <div className="flex flex-wrap items-center gap-4 p-4">
              <BookCover id={t.titleId} title={t.title} size="sm" />
              <div className="min-w-[220px] flex-1">
                <div className="flex flex-wrap items-center gap-2"><span className="code">{t.titleId}</span><b className="font-display text-lg">{t.title}</b>{!t.active && <Status s="BAD">Ngừng lưu hành</Status>}</div>
                <div className="muted">{t.authors} · {DOC[t.docType]}</div>
              </div>
              <div className="w-full max-w-[260px]">
                <div className="mb-1 flex justify-between text-xs text-gray-500"><span>{r.copies.length} bản</span><span>sẵn sàng {n('AVAILABLE')} · giữ {n('RESERVED')} · mượn {n('BORROWED')}</span></div>
                <StackBar total={r.copies.length} parts={BAR.map(([s, cls, label]) => ({ n: n(s), cls, label }))} />
              </div>
              <div className="flex gap-2">
                <button className="btn btn-sm" onClick={() => setEdit({ isNew: false, data: { ...t } })}><Pencil className="h-4 w-4" />Sửa</button>
                <button data-shot="copies" className={isOpen ? 'btn-pri btn-sm' : 'btn btn-sm'} onClick={() => setOpen(isOpen ? null : t.titleId)}>Bản sách<ChevronDown className={`h-4 w-4 transition ${isOpen ? 'rotate-180' : ''}`} /></button>
              </div>
            </div>
            {isOpen && (
              <div className="fade-in border-t border-gray-100 bg-gray-50/60 p-4">
                <div className="table-wrap"><table className="w-full text-[15px]">
                  <thead><tr><th>Mã bản</th><th>Vị trí</th><th>Chế độ</th><th>Trạng thái</th></tr></thead>
                  <tbody>{r.copies.map(({ copy: c }) => {
                    const busy = c.status === 'RESERVED' || c.status === 'BORROWED';
                    return (
                      <tr key={c.copyId}>
                        <td><span className="code">{c.barcode}</span></td>
                        <td><select className="input" aria-label="Vị trí" value={c.locationId} onChange={(e) => updateCopy(c, { locationId: e.target.value })}>
                          {locs.map((l) => <option key={l.locationId} value={l.locationId}>{locLabel(l)}</option>)}</select></td>
                        <td><select className="input" aria-label="Chế độ" disabled={busy} value={c.usageMode} onChange={(e) => updateCopy(c, { usageMode: e.target.value })}>
                          {Object.entries(USAGE).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></td>
                        <td>{busy ? <Status s={c.status}>{c.status === 'RESERVED' ? 'Đang giữ chỗ' : 'Đang mượn'}</Status> : (
                          <select className="input" aria-label="Trạng thái" value={c.status} onChange={(e) => updateCopy(c, { status: e.target.value })}>
                            <option value="AVAILABLE">Sẵn sàng</option><option value="DAMAGED">Hư hỏng</option><option value="LOST">Mất</option></select>)}</td>
                      </tr>);
                  })}</tbody></table></div>
                <div className="mt-4 rounded-xl border border-dashed border-gray-300 bg-white p-4">
                  <div className="mb-3 flex items-center gap-2 font-semibold"><Plus className="h-4 w-4 text-brand" />Thêm bản sách mới</div>
                  <div className="grid items-end gap-3 sm:grid-cols-[1fr_1.4fr_1fr_auto]">
                    <div><label htmlFor={'nb' + t.titleId}>Mã bản sách</label><input id={'nb' + t.titleId} className="input" value={copy.barcode} onChange={(e) => setCopy({ ...copy, barcode: e.target.value })} placeholder="BS2001" /></div>
                    <div><label htmlFor={'nl' + t.titleId}>Vị trí</label><select id={'nl' + t.titleId} className="input" value={copy.locationId} onChange={(e) => setCopy({ ...copy, locationId: e.target.value })}>
                      {locs.map((l) => <option key={l.locationId} value={l.locationId}>{locLabel(l)}</option>)}</select></div>
                    <div><label htmlFor={'nu' + t.titleId}>Chế độ</label><select id={'nu' + t.titleId} className="input" value={copy.usageMode} onChange={(e) => setCopy({ ...copy, usageMode: e.target.value })}>
                      {Object.entries(USAGE).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></div>
                    <button className="btn-pri" onClick={() => addCopy(t.titleId)}>Thêm</button>
                  </div>
                </div>
              </div>
            )}
          </div>);
      })}</div>
      {!rows.length && <Empty className="mt-5" icon={SearchX} title="Không có đầu sách phù hợp" />}
    </>
  );
}
