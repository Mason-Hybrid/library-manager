import { useEffect, useState } from 'react';
import { Plus, Pencil, ChevronDown, BookPlus, SearchX, MapPin, Sparkles } from '../components/icons';
import { api } from '../api/client';
import Head from '../components/Head';
import Msg, { fromError } from '../components/Msg';
import Status from '../components/Status';
import { BookCover, Empty, Modal, SearchInput, SkeletonTable, StackBar } from '../components/ui';

const DOC = { TEXTBOOK: 'Giáo trình', REFERENCE: 'Tham khảo' };
const USAGE = { BORROWABLE: 'Cho mượn về', READ_ONLY: 'Chỉ đọc tại chỗ' };
const EMPTY = { titleId: '', isbn: '', title: '', authors: '', publisher: '', publishYear: '', docType: 'TEXTBOOK', active: true };
const EMPTY_LOC = { locationId: '', branch: '', room: '', shelfCode: '', pickupCounter: '' };
const BAR = [
  ['AVAILABLE_BORROWABLE', 'bg-ok', 'Sẵn sàng', (c) => c.copy.status === 'AVAILABLE' && c.copy.usageMode !== 'READ_ONLY'],
  ['READ_ONLY', 'bg-readonly-bar', 'Đọc tại chỗ', (c) => c.copy.status === 'AVAILABLE' && c.copy.usageMode === 'READ_ONLY'],
  ['RESERVED', 'bg-brass', 'Đang giữ chỗ', (c) => c.copy.status === 'RESERVED'],
  ['BORROWED', 'bg-loan', 'Đang mượn', (c) => c.copy.status === 'BORROWED'],
  ['DAMAGED', 'bg-warn', 'Hư hỏng', (c) => c.copy.status === 'DAMAGED'],
  ['LOST', 'bg-danger', 'Mất', (c) => c.copy.status === 'LOST'],
];

function summarizeCopies(copies) {
  const count = (fn) => copies.filter(fn).length;
  const parts = [];
  const readOnly = count((c) => c.copy.usageMode === 'READ_ONLY' && c.copy.status === 'AVAILABLE');
  const avail = count((c) => c.copy.usageMode !== 'READ_ONLY' && c.copy.status === 'AVAILABLE');
  const res = count((c) => c.copy.status === 'RESERVED');
  const bor = count((c) => c.copy.status === 'BORROWED');
  const dmg = count((c) => c.copy.status === 'DAMAGED');
  const lost = count((c) => c.copy.status === 'LOST');
  if (avail) parts.push(`sẵn ${avail}`);
  if (readOnly) parts.push(`tại chỗ ${readOnly}`);
  if (res) parts.push(`giữ ${res}`);
  if (bor) parts.push(`mượn ${bor}`);
  if (dmg) parts.push(`hư ${dmg}`);
  if (lost) parts.push(`mất ${lost}`);
  return parts.length ? parts.join(' · ') : 'chưa có bản';
}

export default function CatalogManagePage() {
  const [q, setQ] = useState('');
  const [rows, setRows] = useState([]);
  const [locs, setLocs] = useState([]);
  const [status, setStatus] = useState('loading');
  const [open, setOpen] = useState(null);
  const [edit, setEdit] = useState(null);
  const [modalErr, setModalErr] = useState(null);
  const [locForm, setLocForm] = useState(null);
  const [locErr, setLocErr] = useState(null);
  const [copyDrafts, setCopyDrafts] = useState({});
  const [confirmCopy, setConfirmCopy] = useState(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);
  const [aiSuggest, setAiSuggest] = useState(null);
  const [aiBusy, setAiBusy] = useState(false);
  const [prevDocType, setPrevDocType] = useState(null);

  const load = () => {
    setStatus((s) => (s === 'ready' ? s : 'loading'));
    api(`/api/catalog/titles?q=${encodeURIComponent(q)}`)
      .then((d) => { setRows(d); setStatus('ready'); })
      .catch((e) => { setMsg(fromError(e)); setStatus('error'); });
  };
  const loadLocs = () => api('/api/catalog/locations').then(setLocs).catch((e) => setMsg(fromError(e)));
  useEffect(() => { loadLocs(); }, []);
  useEffect(() => {
    const t = setTimeout(load, 200);
    return () => clearTimeout(t);
  }, [q]);

  const draftOf = (tid) => copyDrafts[tid] || { barcode: '', locationId: locs[0]?.locationId || 'L1', usageMode: 'BORROWABLE' };
  const setDraft = (tid, patch) => setCopyDrafts((prev) => ({ ...prev, [tid]: { ...draftOf(tid), ...patch } }));

  const saveTitle = async (e) => {
    e.preventDefault();
    if (busy) return;
    if (!edit.data.titleId.trim() || !edit.data.title.trim()) {
      setModalErr({ ok: false, message: 'Vui lòng nhập đầy đủ mã sách và tên sách.' });
      return;
    }
    setBusy(true);
    setModalErr(null);
    const d = { ...edit.data, publishYear: edit.data.publishYear ? +edit.data.publishYear : null };
    try {
      await (edit.isNew ? api('/api/catalog/titles', { method: 'POST', body: d }) : api(`/api/catalog/titles/${d.titleId}`, { method: 'PUT', body: d }));
      setMsg({ ok: true, message: `Đã lưu đầu sách ${d.titleId.toUpperCase()}.` });
      setEdit(null);
      load();
    } catch (ex) {
      setModalErr(fromError(ex));
    } finally {
      setBusy(false);
    }
  };

  const saveLocation = async (e) => {
    e.preventDefault();
    if (busy) return;
    if (!locForm.locationId.trim() || !locForm.room.trim() || !locForm.shelfCode.trim()) {
      setLocErr({ ok: false, message: 'Vui lòng nhập mã vị trí, phòng và mã giá.' });
      return;
    }
    setBusy(true);
    setLocErr(null);
    try {
      const saved = await api('/api/catalog/locations', { method: 'POST', body: locForm });
      setMsg({ ok: true, message: `Đã thêm vị trí ${saved.locationId}.` });
      setLocForm(null);
      loadLocs();
    } catch (ex) {
      setLocErr(fromError(ex));
    } finally {
      setBusy(false);
    }
  };

  const addCopy = async (e, tid) => {
    e.preventDefault();
    const d = draftOf(tid);
    if (busy || !d.barcode.trim()) return;
    setBusy(true);
    try {
      await api(`/api/catalog/titles/${tid}/copies`, { method: 'POST', body: d });
      setMsg({ ok: true, message: `Đã thêm bản sách ${d.barcode.toUpperCase()}.` });
      setDraft(tid, { barcode: '' });
      load();
    } catch (ex) {
      setMsg(fromError(ex));
    } finally {
      setBusy(false);
    }
  };

  const execUpdateCopy = async (c, patch) => {
    if (busy) return;
    setBusy(true);
    try {
      await api(`/api/catalog/copies/${c.copyId}`, { method: 'PUT', body: { locationId: c.locationId, usageMode: c.usageMode, status: c.status, ...patch } });
      setMsg({ ok: true, message: `Đã cập nhật bản sách ${c.barcode}.` });
      load();
    } catch (ex) {
      setMsg(fromError(ex));
    } finally {
      setBusy(false);
    }
  };

  const updateCopy = (c, patch) => {
    if (patch.status === 'DAMAGED' || patch.status === 'LOST') {
      setConfirmCopy({ c, patch });
      return;
    }
    execUpdateCopy(c, patch);
  };

  const suggestByAi = async () => {
    if (!edit?.data?.title?.trim() || aiBusy) return;
    setAiBusy(true);
    setModalErr(null);
    try {
      const res = await api('/api/assistant/suggest-title', {
        method: 'POST',
        body: {
          title: edit.data.title,
          authors: edit.data.authors,
          publisher: edit.data.publisher,
          publishYear: edit.data.publishYear ? +edit.data.publishYear : null,
        },
      });
      setAiSuggest(res);
      if (res.docType === 'TEXTBOOK' || res.docType === 'REFERENCE') {
        setPrevDocType(edit.data.docType);
        setEdit((prev) => (prev ? { ...prev, data: { ...prev.data, docType: res.docType } } : prev));
      }
    } catch (ex) {
      setModalErr(fromError(ex));
    } finally {
      setAiBusy(false);
    }
  };

  const f = (k) => ({ id: `f-${k}`, value: edit.data[k] ?? '', onChange: (e) => setEdit({ ...edit, data: { ...edit.data, [k]: e.target.value } }) });
  const lf = (k) => ({ id: `loc-${k}`, value: locForm[k] ?? '', onChange: (e) => setLocForm({ ...locForm, [k]: e.target.value }) });
  const locLabel = (l) => `${l.shelfCode} · ${l.room.split(',')[0]}`;

  return (
    <>
      <Head
        title="Sách và bản sách"
        lead="Quản lý danh mục đầu sách, bản sách và vị trí lưu trữ trên kệ."
        actions={
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn" onClick={() => { setLocErr(null); setLocForm({ ...EMPTY_LOC }); }}>
              <MapPin className="h-4 w-4" />
              Vị trí lưu trữ
            </button>
            <button type="button" className="btn-pri" onClick={() => { setModalErr(null); setAiSuggest(null); setPrevDocType(null); setEdit({ isNew: true, data: { ...EMPTY } }); }}>
              <BookPlus className="h-4 w-4" />
              Thêm đầu sách
            </button>
          </div>
        }
      />

      <div className="max-w-xl">
        <SearchInput
          id="mq"
          value={q}
          onChange={setQ}
          placeholder="Tìm theo tên sách, tác giả, ISBN, mã sách hoặc mã bản"
          ariaLabel="Tìm đầu sách"
        />
      </div>

      <Msg m={msg} onClose={() => setMsg(null)} />

      {edit && (
        <Modal
          title={edit.isNew ? 'Thêm đầu sách' : `Sửa đầu sách ${edit.data.titleId}`}
          onClose={() => { setAiSuggest(null); setPrevDocType(null); setEdit(null); }}
          onSubmit={saveTitle}
          wide
          footer={
            <>
              <button type="button" className="btn" onClick={() => { setAiSuggest(null); setPrevDocType(null); setEdit(null); }}>Hủy</button>
              <button type="submit" className="btn-pri" disabled={busy}>{busy ? 'Đang lưu...' : 'Lưu đầu sách'}</button>
            </>
          }
        >
          <Msg m={modalErr} className="mb-3 mt-0" onClose={() => setModalErr(null)} />
          <div className="grid gap-3 sm:grid-cols-6">
            <div className="sm:col-span-2">
              <label htmlFor="f-titleId">Mã sách <span className="text-danger">*</span></label>
              <input required className="input font-mono" disabled={!edit.isNew} {...f('titleId')} />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="f-docType">Loại tài liệu</label>
              <select className="input" {...f('docType')}>
                <option value="TEXTBOOK">Giáo trình</option>
                <option value="REFERENCE">Tham khảo</option>
              </select>
            </div>
            {(() => {
              const hasInUse = !edit.isNew && rows
                .find((r) => r.title.titleId === edit.data.titleId)?.copies
                .some((c) => c.copy.status === 'RESERVED' || c.copy.status === 'BORROWED');
              return (
                <div className="sm:col-span-2 flex flex-col justify-end pb-2">
                  <label className={`flex items-center gap-2 text-[13.5px] text-ink mb-0 ${hasInUse && edit.data.active ? 'opacity-70 cursor-not-allowed' : 'cursor-pointer'}`}>
                    <input
                      type="checkbox"
                      className="h-4 w-4 accent-[#1E3A5F]"
                      checked={edit.data.active}
                      disabled={hasInUse && edit.data.active}
                      onChange={(e) => setEdit({ ...edit, data: { ...edit.data, active: e.target.checked } })}
                    />
                    Đang lưu hành
                  </label>
                  {hasInUse && edit.data.active && (
                    <p className="mt-1 text-[11px] text-ink-muted">
                      Đang có bản giữ chỗ hoặc đang mượn.
                    </p>
                  )}
                </div>
              );
            })()}
            <div className="sm:col-span-6">
              <label htmlFor="f-title">Tên sách <span className="text-danger">*</span></label>
              <input required className="input" {...f('title')} />
            </div>
            <div className="sm:col-span-6">
              <label htmlFor="f-authors">Tác giả <span className="text-danger">*</span></label>
              <input required className="input" {...f('authors')} />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="f-isbn">ISBN</label>
              <input className="input font-mono" {...f('isbn')} />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="f-publisher">Nhà xuất bản</label>
              <input className="input" {...f('publisher')} />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="f-publishYear">Năm xuất bản</label>
              <input type="number" min="1900" max="2100" className="input font-mono" {...f('publishYear')} />
            </div>
            <div className="sm:col-span-6 flex items-center justify-between gap-3 rounded-[3px] border border-ink/15 bg-subtle/50 px-3.5 py-2">
              <span className="text-[12.5px] text-ink-secondary truncate">
                Gợi ý loại tài liệu, kệ và từ khóa biên mục từ tên sách.
              </span>
              <button
                type="button"
                className="btn btn-sm flex-none"
                disabled={aiBusy || !edit.data.title.trim()}
                onClick={suggestByAi}
              >
                <Sparkles className="h-3.5 w-3.5 text-brand" />
                {aiBusy ? 'Đang phân tích...' : 'Gợi ý phân loại bằng AI'}
              </button>
            </div>
            {aiSuggest && (
              <div className="sm:col-span-6 rounded-[3px] border border-ok-border bg-ok-bg px-3.5 py-2.5 text-[12.5px] text-ink space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-ok">
                      Đã áp dụng loại tài liệu: {aiSuggest.docType === 'TEXTBOOK' ? 'Giáo trình' : 'Tham khảo'}
                    </span>
                    {prevDocType && prevDocType !== aiSuggest.docType && (
                      <button
                        type="button"
                        className="text-[11.5px] font-semibold text-brand underline underline-offset-2 cursor-pointer"
                        onClick={() => {
                          setEdit((prev) => (prev ? { ...prev, data: { ...prev.data, docType: prevDocType } } : prev));
                          setPrevDocType(null);
                        }}
                      >
                        Hoàn tác
                      </button>
                    )}
                  </div>
                  <span className="font-mono text-[11px] text-ink-muted">{aiSuggest.provider} · {aiSuggest.model}</span>
                </div>
                <div className="text-[11px] font-medium text-ink-muted">Tham khảo biên mục (chỉ xem trước):</div>
                <p className="text-ink-secondary leading-snug">{aiSuggest.summary}</p>
                {aiSuggest.shelfHint && (
                  <p className="text-[12px] text-ink-secondary">Kệ đề xuất: <span className="code">{aiSuggest.shelfHint}</span></p>
                )}
                {aiSuggest.keywords?.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-0.5">
                    {aiSuggest.keywords.map((kw) => <span key={kw} className="tag">{kw}</span>)}
                  </div>
                )}
                {aiSuggest.notice && <p className="text-[11.5px] text-brass">{aiSuggest.notice}</p>}
              </div>
            )}
          </div>
        </Modal>
      )}

      {status === 'loading' ? (
        <div className="mt-5"><SkeletonTable rows={6} cols={4} /></div>
      ) : (
        <div className="mt-5 space-y-3">
          {rows.map((r) => {
            const t = r.title;
            const isOpen = open === t.titleId;
            return (
              <div key={t.titleId} className={`card overflow-hidden p-0 transition ${isOpen ? 'border-brand ring-1 ring-brand/25' : ''}`}>
                <div className="flex flex-wrap items-center gap-4 p-4">
                  <BookCover id={t.titleId} isbn={t.isbn} title={t.title} authors={t.authors} publishYear={t.publishYear} docType={t.docType} size="sm" />
                  <div className="min-w-[220px] flex-1">
                    <div className="flex flex-wrap items-baseline gap-2">
                      <span className="code flex-none">{t.titleId}</span>
                      <span className="font-display text-[19px] font-semibold leading-snug text-ink">{t.title}</span>
                      {!t.active && <Status s="BAD">Ngừng lưu hành</Status>}
                    </div>
                    <div className="mt-0.5 muted">
                      {t.authors} · {DOC[t.docType]} · <span className="whitespace-nowrap">ISBN <span className="font-mono">{t.isbn}</span></span>
                    </div>
                  </div>
                  <div className="w-full max-w-[260px]">
                    <div className="mb-1.5 flex items-baseline justify-between gap-2 text-[11px] text-ink-secondary tabular">
                      <span className="font-semibold text-ink flex-none">{r.copies.length} bản</span>
                      <span className="truncate">{summarizeCopies(r.copies)}</span>
                    </div>
                    <StackBar total={r.copies.length} parts={BAR.map(([, cls, label, fn]) => ({ n: r.copies.filter(fn).length, cls, label }))} />
                  </div>
                  <div className="flex gap-2">
                    <button type="button" className="btn btn-sm" onClick={() => { setModalErr(null); setEdit({ isNew: false, data: { ...t } }); }}>
                      <Pencil className="h-3.5 w-3.5" />
                      Sửa
                    </button>
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      className={isOpen ? 'btn-pri btn-sm' : 'btn btn-sm'}
                      onClick={() => setOpen(isOpen ? null : t.titleId)}
                    >
                      Bản sách
                      <ChevronDown className={`h-3.5 w-3.5 transition ${isOpen ? 'rotate-180' : ''}`} />
                    </button>
                  </div>
                </div>

                {isOpen && (
                  <div className="fade-in border-t border-rule bg-canvas/80 p-4">
                    <div className="table-wrap scroll-cue shadow-none">
                      <table className="w-full min-w-[640px]">
                        <thead>
                          <tr><th>Mã bản</th><th>Vị trí</th><th>Chế độ</th><th>Trạng thái</th></tr>
                        </thead>
                        <tbody>
                          {r.copies.map(({ copy: c }) => {
                            const locked = c.status === 'RESERVED' || c.status === 'BORROWED';
                            return (
                              <tr key={c.copyId}>
                                <td><span className="code">{c.barcode}</span></td>
                                <td>
                                  <select
                                    className="input min-h-[38px]"
                                    aria-label={`Vị trí của bản ${c.barcode}`}
                                    disabled={busy}
                                    value={c.locationId}
                                    onChange={(e) => updateCopy(c, { locationId: e.target.value })}
                                  >
                                    {locs.map((l) => <option key={l.locationId} value={l.locationId}>{locLabel(l)}</option>)}
                                  </select>
                                </td>
                                <td>
                                  <select
                                    className="input min-h-[38px]"
                                    aria-label={`Chế độ sử dụng của bản ${c.barcode}`}
                                    disabled={locked || busy}
                                    value={c.usageMode}
                                    onChange={(e) => updateCopy(c, { usageMode: e.target.value })}
                                  >
                                    {Object.entries(USAGE).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                                  </select>
                                </td>
                                <td>
                                  {locked ? (
                                    <Status s={c.status}>{c.status === 'RESERVED' ? 'Đang giữ chỗ' : 'Đang mượn'}</Status>
                                  ) : (
                                    <select
                                      className="input min-h-[38px]"
                                      aria-label={`Trạng thái của bản ${c.barcode}`}
                                      disabled={busy}
                                      value={c.status}
                                      onChange={(e) => updateCopy(c, { status: e.target.value })}
                                    >
                                      <option value="AVAILABLE">Sẵn sàng</option>
                                      <option value="DAMAGED">Hư hỏng</option>
                                      <option value="LOST">Mất</option>
                                    </select>
                                  )}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>

                    <form onSubmit={(e) => addCopy(e, t.titleId)} className="mt-4 rounded-[3px] border border-dashed border-ink/30 bg-surface p-4">
                      <div className="mb-3 flex items-center gap-2 text-[13px] font-semibold text-ink">
                        <Plus className="h-4 w-4 text-brand" />
                        Thêm bản sách mới
                      </div>
                      <div className="grid items-end gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)_minmax(0,1fr)_auto]">
                        <div className="min-w-0">
                          <label htmlFor={`nb-${t.titleId}`}>Mã bản sách</label>
                          <input
                            id={`nb-${t.titleId}`}
                            required
                            className="input h-[42px] font-mono"
                            value={draftOf(t.titleId).barcode}
                            onChange={(e) => setDraft(t.titleId, { barcode: e.target.value })}
                            placeholder="BS2001"
                          />
                        </div>
                        <div className="min-w-0">
                          <label htmlFor={`nl-${t.titleId}`}>Vị trí</label>
                          <select
                            id={`nl-${t.titleId}`}
                            className="input h-[42px] truncate"
                            value={draftOf(t.titleId).locationId}
                            onChange={(e) => setDraft(t.titleId, { locationId: e.target.value })}
                          >
                            {locs.map((l) => <option key={l.locationId} value={l.locationId}>{locLabel(l)}</option>)}
                          </select>
                        </div>
                        <div className="min-w-0">
                          <label htmlFor={`nu-${t.titleId}`}>Chế độ</label>
                          <select
                            id={`nu-${t.titleId}`}
                            className="input h-[42px] truncate"
                            value={draftOf(t.titleId).usageMode}
                            onChange={(e) => setDraft(t.titleId, { usageMode: e.target.value })}
                          >
                            {Object.entries(USAGE).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                          </select>
                        </div>
                        <button type="submit" className="btn-pri h-[42px] flex-none" disabled={!draftOf(t.titleId).barcode.trim() || busy}>
                          Thêm
                        </button>
                      </div>
                    </form>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {status === 'ready' && !rows.length && (
        <Empty
          className="mt-5"
          icon={SearchX}
          title="Không có đầu sách phù hợp"
          action={q && <button type="button" className="btn" onClick={() => setQ('')}>Xóa từ khóa</button>}
        />
      )}

      {locForm && (
        <Modal
          title="Quản lý vị trí lưu trữ"
          onClose={() => setLocForm(null)}
          onSubmit={saveLocation}
          wide
          footer={
            <>
              <button type="button" className="btn" onClick={() => setLocForm(null)}>Đóng</button>
              <button type="submit" className="btn-pri" disabled={busy}>{busy ? 'Đang lưu...' : 'Thêm vị trí mới'}</button>
            </>
          }
        >
          {locs.length > 0 && (
            <div className="mb-5">
              <div className="mb-2 font-mono text-[11px] font-semibold uppercase tracking-[0.06em] text-ink-muted">Vị trí hiện có ({locs.length})</div>
              <div className="table-wrap max-h-40 overflow-y-auto shadow-none">
                <table className="w-full text-[12.5px]">
                  <thead>
                    <tr><th className="py-2">Mã</th><th className="py-2">Giá</th><th className="py-2">Phòng</th><th className="py-2">Quầy nhận</th></tr>
                  </thead>
                  <tbody>
                    {locs.map((l) => (
                      <tr key={l.locationId}>
                        <td className="py-2"><span className="code">{l.locationId}</span></td>
                        <td className="py-2 font-mono">{l.shelfCode}</td>
                        <td className="py-2">{l.room}</td>
                        <td className="py-2 text-ink-secondary">{l.pickupCounter}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
          <Msg m={locErr} className="mb-4 mt-0" onClose={() => setLocErr(null)} />
          <div className="grid gap-4 sm:grid-cols-2">
            <div><label htmlFor="loc-locationId">Mã vị trí</label><input required className="input font-mono" placeholder="L5" {...lf('locationId')} /></div>
            <div><label htmlFor="loc-shelfCode">Mã giá</label><input required className="input font-mono" placeholder="GT-A03" {...lf('shelfCode')} /></div>
            <div className="sm:col-span-2"><label htmlFor="loc-branch">Cơ sở</label><input required className="input" placeholder="Thư viện trung tâm" {...lf('branch')} /></div>
            <div className="sm:col-span-2"><label htmlFor="loc-room">Phòng</label><input required className="input" placeholder="Phòng mượn giáo trình, tầng 2" {...lf('room')} /></div>
            <div className="sm:col-span-2"><label htmlFor="loc-pickupCounter">Quầy nhận sách</label><input required className="input" placeholder="Quầy mượn trả tầng 2" {...lf('pickupCounter')} /></div>
          </div>
        </Modal>
      )}

      {confirmCopy && (
        <Modal
          title="Xác nhận đổi trạng thái bản sách"
          onClose={() => setConfirmCopy(null)}
          footer={
            <>
              <button type="button" className="btn" onClick={() => setConfirmCopy(null)}>Hủy</button>
              <button
                type="button"
                className="btn-danger"
                onClick={() => { const { c, patch } = confirmCopy; setConfirmCopy(null); execUpdateCopy(c, patch); }}
              >
                Xác nhận đổi trạng thái
              </button>
            </>
          }
        >
          <p className="text-[14px] text-ink">
            Bạn sắp đổi trạng thái bản sách <span className="code">{confirmCopy.c.barcode}</span> sang{' '}
            <b>{confirmCopy.patch.status === 'DAMAGED' ? 'Hư hỏng' : 'Mất'}</b>.
          </p>
        </Modal>
      )}
    </>
  );
}
