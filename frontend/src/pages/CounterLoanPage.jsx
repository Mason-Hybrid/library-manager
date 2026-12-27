import { useEffect, useRef, useState } from 'react';
import { ScanLine, UserSearch, X, RotateCcw, CheckCircle2, BookmarkCheck, CalendarDays, Plus, PackageOpen } from '../components/icons';
import { api } from '../api/client';
import Head from '../components/Head';
import Msg, { fromError, fromResult } from '../components/Msg';
import Status from '../components/Status';
import { Avatar, BookCover, Empty, LibEmblem, Modal } from '../components/ui';
import { fmtDate, fmtDateTime, todayIso } from '../utils/format';

const norm = (s = '') => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[đĐ]/g, 'd').toLowerCase().trim();
const GROUP_LABEL = { STUDENT: 'Sinh viên', LECTURER: 'Giảng viên' };

const Step = ({ n, title, emblem, done }) => (
  <div className="section-title mb-4">
    <span className={`inline-flex h-6 w-6 flex-none items-center justify-center rounded-[2px] font-mono text-[12px] font-semibold ${
      done ? 'bg-ok text-white' : 'bg-sidebar text-[#F2F2EE]'
    }`}>
      {done ? <CheckCircle2 className="h-3.5 w-3.5" /> : n}
    </span>
    {!done && emblem && <LibEmblem name={emblem} className="h-[18px] w-[18px] flex-none text-brand" />}
    {title}
  </div>
);

export default function CounterLoanPage() {
  const [code, setCode] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [showReaderDrop, setShowReaderDrop] = useState(false);
  const [allCopies, setAllCopies] = useState([]);
  const [showCopyDrop, setShowCopyDrop] = useState(false);
  const [desk, setDesk] = useState(null);
  const [items, setItems] = useState([]);
  const [barcode, setBarcode] = useState('');
  const [msg, setMsg] = useState(null);
  const [busyReader, setBusyReader] = useState(false);
  const [busyAdd, setBusyAdd] = useState(false);
  const [busy, setBusy] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const rcRef = useRef(null);
  const bcRef = useRef(null);

  const loadCopies = () => {
    api('/api/catalog/titles')
      .then((rows) => {
        const flat = [];
        (rows || []).forEach((r) => {
          (r.copies || []).forEach(({ copy, location }) => {
            flat.push({
              copyId: copy.copyId,
              barcode: copy.barcode,
              titleId: r.title.titleId,
              title: r.title.title,
              docType: r.title.docType,
              usageMode: copy.usageMode,
              status: copy.status,
              shelfCode: location?.shelfCode || '',
              room: location?.room || '',
            });
          });
        });
        setAllCopies(flat);
      })
      .catch(() => {});
  };

  useEffect(() => {
    loadCopies();
  }, []);

  useEffect(() => {
    const q = code.trim();
    const t = setTimeout(() => {
      api(`/api/readers?q=${encodeURIComponent(q)}`).then(setSuggestions).catch(() => {});
    }, 180);
    return () => clearTimeout(t);
  }, [code]);

  const refs = (list) => list.map((i) => ({ copyId: i.copyId, reservationId: i.reservationId }));

  const loadReader = async (c = code) => {
    if (busyReader) return;
    setBusyReader(true);
    setShowReaderDrop(false);
    setItems([]);
    setDesk(null);
    setCode(c.trim().toUpperCase());
    try {
      setDesk(await api(`/api/circulation/readers/${encodeURIComponent(c.trim() || ' ')}`));
      setMsg(null);
      setTimeout(() => bcRef.current?.focus());
    } catch (e) {
      setMsg(fromError(e));
    } finally {
      setBusyReader(false);
    }
  };

  const add = async (bc) => {
    if (busyAdd || !desk || !String(bc || '').trim()) return;
    setBusyAdd(true);
    setShowCopyDrop(false);
    try {
      const it = await api('/api/circulation/items', { method: 'POST', body: { readerId: desk.readerId, items: refs(items), barcode: bc } });
      setItems((prev) => [...prev, it]);
      setBarcode('');
      setMsg(null);
    } catch (e) {
      setMsg(fromError(e));
    } finally {
      setBusyAdd(false);
      bcRef.current?.focus();
    }
  };

  const confirm = async () => {
    if (busy || !desk || !items.length) return;
    setBusy(true);
    try {
      setMsg(fromResult(await api('/api/circulation/loans', { method: 'POST', body: { readerId: desk.readerId, items: refs(items) } })));
      setItems([]);
      loadCopies();
      setDesk(await api(`/api/circulation/readers/${encodeURIComponent(desk.readerCode)}`).catch(() => desk));
    } catch (e) {
      setMsg(fromError(e));
    } finally {
      setBusy(false);
    }
  };

  const reset = () => {
    setDesk(null);
    setItems([]);
    setCode('');
    setBarcode('');
    setMsg(null);
    setConfirmReset(false);
    setTimeout(() => rcRef.current?.focus());
  };

  const requestReset = () => {
    if (items.length > 0) setConfirmReset(true);
    else reset();
  };

  const today = todayIso();
  const heldCopyIds = new Set((desk?.held || []).map((h) => h.copyId));
  const chosenCopyIds = new Set(items.map((i) => i.copyId));
  const bcKw = norm(barcode);
  const matchingCopies = desk ? allCopies.filter((c) => {
    if (c.usageMode !== 'BORROWABLE' || chosenCopyIds.has(c.copyId)) return false;
    const isHeldSelf = c.status === 'RESERVED' && heldCopyIds.has(c.copyId);
    if (c.status !== 'AVAILABLE' && !isHeldSelf) return false;
    if (!bcKw) return true;
    return norm(`${c.barcode} ${c.title} ${c.titleId} ${c.shelfCode}`).includes(bcKw);
  }).slice(0, 7) : [];

  const remaining = (q) => {
    const inList = items.filter((i) => i.docTypeLabel === q.label);
    const fromHeld = inList.filter((i) => i.reservationId).length;
    return Math.max(0, q.remaining - inList.length + fromHeld);
  };

  useEffect(() => {
    const onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && desk && items.length > 0 && !busy) {
        e.preventDefault();
        confirm();
        return;
      }
      if (e.key === '/' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        const tag = document.activeElement?.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || document.activeElement?.isContentEditable) return;
        e.preventDefault();
        e.stopPropagation();
        requestAnimationFrame(() => {
          if (desk) bcRef.current?.focus();
          else rcRef.current?.focus();
        });
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [desk, items, busy]);

  return (
    <>
      <Head
        title="Lập phiếu mượn tại quầy"
        lead="Nhập mã thẻ độc giả và quét các bản sách cần lập phiếu trong lượt mượn."
        actions={(desk || items.length > 0 || code.trim()) && (
          <button type="button" className="btn" onClick={requestReset}>
            <RotateCcw className="h-4 w-4" />
            Lượt mới
          </button>
        )}
      />

      <Msg m={msg} onClose={() => setMsg(null)} />

      <div className="grid items-start gap-6 lg:grid-cols-[1fr_1.12fr]">
        <div className="card p-6">
          <Step n="1" title="Độc giả" emblem="identification-card" done={!!desk} />
          <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); loadReader(); }}>
            <div className="relative flex-1 min-w-0">
              <UserSearch className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
              <label htmlFor="rc" className="sr-only">Mã độc giả</label>
              <input
                id="rc"
                ref={rcRef}
                autoComplete="off"
                className={`input h-11 pl-10 font-mono text-[13.5px] ${code ? 'pr-9' : ''}`}
                placeholder="Mã thẻ, VD: SV001"
                value={code}
                onFocus={() => setShowReaderDrop(true)}
                onBlur={() => setTimeout(() => setShowReaderDrop(false), 160)}
                onKeyDown={(e) => { if (e.key === 'Escape') setShowReaderDrop(false); }}
                onChange={(e) => { setCode(e.target.value); setShowReaderDrop(true); }}
              />
              {code && (
                <button
                  type="button"
                  aria-label="Xóa mã độc giả"
                  onClick={() => { setCode(''); setShowReaderDrop(true); rcRef.current?.focus(); }}
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 flex h-8 w-8 items-center justify-center rounded-[2px] text-ink-muted hover:bg-subtle hover:text-ink cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
              {showReaderDrop && suggestions.length > 0 && (
                <ul
                  role="listbox"
                  aria-label="Gợi ý độc giả"
                  className="absolute left-0 right-0 top-full z-30 mt-1 max-h-64 overflow-y-auto rounded-[3px] border border-ink/25 bg-surface shadow-modal divide-y divide-rule"
                >
                  {suggestions.slice(0, 6).map((s) => {
                    const expired = s.cardStatus === 'ACTIVE' && String(s.cardExpiry) < today;
                    const valid = s.cardStatus === 'ACTIVE' && !expired;
                    return (
                      <li key={s.readerId}>
                        <button
                          type="button"
                          onMouseDown={(e) => { e.preventDefault(); loadReader(s.readerCode); }}
                          className="flex w-full items-center justify-between gap-2 px-3 py-2.5 text-left hover:bg-canvas transition cursor-pointer"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="code">{s.readerCode}</span>
                              <span className="truncate text-[13px] font-semibold text-ink">{s.fullName}</span>
                            </div>
                            <div className="mt-0.5 text-[11.5px] text-ink-muted">{GROUP_LABEL[s.readerGroup] || s.readerGroup}</div>
                          </div>
                          <Status s={valid ? 'OK' : 'BAD'}>
                            {expired ? 'Hết hạn' : s.cardStatus === 'LOCKED' ? 'Bị khóa' : 'Hoạt động'}
                          </Status>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
            <button className="btn-pri h-11 flex-none" type="submit" disabled={busyReader || !code.trim()}>
              {busyReader ? 'Đang tải...' : 'Kiểm tra'}
            </button>
          </form>

          {desk ? (
            <div className="fade-in mt-5 space-y-5">
              <div className="flex items-center gap-3.5 rounded-[3px] border border-ok-border bg-ok-bg p-4">
                <Avatar name={desk.fullName} id={desk.readerCode} size={12} />
                <div className="min-w-0 flex-1">
                  <div className="font-display text-[20px] font-semibold leading-snug text-ink">{desk.fullName}</div>
                  <div className="text-[12px] text-ink-secondary tabular">
                    <span className="font-mono font-medium">{desk.readerCode}</span> · {desk.groupLabel}
                  </div>
                </div>
                <div className="text-right">
                  <Status s="OK">Thẻ hoạt động</Status>
                  <div className="mt-1 text-[11px] text-ink-muted tabular">đến {fmtDate(desk.cardExpiry)}</div>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                {desk.quotas.map((q) => {
                  const left = remaining(q);
                  const pctLeft = q.max ? (left / q.max) * 100 : 0;
                  return (
                    <div key={q.label} className="rounded-[3px] border border-rule bg-canvas/60 p-3">
                      <div className="flex items-baseline justify-between text-[13px]">
                        <span className="font-medium text-ink">{q.label}</span>
                        <span className={`tabular font-semibold ${left ? 'text-ok' : 'text-danger'}`}>
                          còn <b className="font-mono">{left}</b>/{q.max}
                        </span>
                      </div>
                      <div className="mt-2 h-1.5 overflow-hidden rounded-[2px] border border-ink/10 bg-subtle">
                        <div className={`h-full ${left ? 'bg-ok' : 'bg-danger'}`} style={{ width: `${pctLeft}%` }} />
                      </div>
                      <div className="mt-1 text-[11px] text-ink-muted tabular">hạn mức khả dụng còn lại</div>
                    </div>
                  );
                })}
              </div>

              <div>
                <h2 className="mb-2 flex items-center gap-2 text-[13px] font-semibold text-ink">
                  <BookmarkCheck className="h-4 w-4 text-brass" />
                  Phiếu đặt đang giữ chỗ
                </h2>
                <ul className="space-y-2">
                  {desk.held.map((h) => {
                    const chosen = items.some((i) => i.copyId === h.copyId);
                    return (
                      <li key={h.reservationId} className="flex items-center gap-3 rounded-[3px] border border-brass-border bg-brass-bg/75 p-3">
                        <BookCover id={h.titleId} isbn={h.isbn} title={h.title} size="sm" />
                        <div className="min-w-0 flex-1">
                          <div className="text-[14px] font-semibold leading-snug text-ink">{h.title}</div>
                          <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-ink-secondary tabular">
                            <span className="code">{h.barcode}</span>
                            <span>phiếu {h.code}</span>
                            <span className="whitespace-nowrap">hạn nhận {fmtDateTime(h.expiresAt)}</span>
                          </div>
                        </div>
                        <button
                          type="button"
                          className={chosen ? 'btn btn-sm' : 'btn-pri btn-sm'}
                          disabled={chosen || busyAdd}
                          onClick={() => add(h.barcode)}
                        >
                          {chosen ? 'Đã chọn' : <><Plus className="h-3.5 w-3.5" />Chọn</>}
                        </button>
                      </li>
                    );
                  })}
                  {!desk.held.length && (
                    <li className="rounded-[3px] border border-rule bg-canvas/70 px-3.5 py-2.5 text-[13px] text-ink-muted">
                      Độc giả không có phiếu đặt nào đang chờ.
                    </li>
                  )}
                </ul>
              </div>
            </div>
          ) : (
            <Empty
              className="mt-5"
              icon={UserSearch}
              title="Chưa chọn độc giả"
              hint="Nhập mã trên thẻ thư viện. Hệ thống sẽ kiểm tra hiệu lực thẻ, sách quá hạn và hạn mức còn lại."
            />
          )}
        </div>

        <div className="card p-6 lg:sticky lg:top-6">
          <Step n="2" title="Bản sách cho lượt mượn" emblem="barcode" done={items.length > 0} />
          <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); add(barcode); }}>
            <div className="relative flex-1 min-w-0">
              <ScanLine className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
              <label htmlFor="bc" className="sr-only">Mã bản sách</label>
              <input
                id="bc"
                ref={bcRef}
                autoComplete="off"
                className="input h-11 pl-10 font-mono text-[13.5px]"
                placeholder={desk ? 'Quét hoặc chọn mã bản sách' : 'Chọn độc giả trước'}
                disabled={!desk || busyAdd}
                value={barcode}
                onFocus={() => setShowCopyDrop(true)}
                onBlur={() => setTimeout(() => setShowCopyDrop(false), 160)}
                onKeyDown={(e) => { if (e.key === 'Escape') setShowCopyDrop(false); }}
                onChange={(e) => { setBarcode(e.target.value); setShowCopyDrop(true); }}
              />
              {showCopyDrop && desk && matchingCopies.length > 0 && (
                <ul
                  role="listbox"
                  aria-label="Gợi ý bản sách khả dụng"
                  className="absolute left-0 right-0 top-full z-30 mt-1 max-h-64 overflow-y-auto rounded-[3px] border border-ink/25 bg-surface shadow-modal divide-y divide-rule"
                >
                  {matchingCopies.map((c) => {
                    const isHeldSelf = c.status === 'RESERVED' && heldCopyIds.has(c.copyId);
                    return (
                      <li key={c.copyId}>
                        <button
                          type="button"
                          onMouseDown={(e) => { e.preventDefault(); add(c.barcode); }}
                          className="flex w-full items-center justify-between gap-2 px-3 py-2.5 text-left hover:bg-canvas transition cursor-pointer"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="code">{c.barcode}</span>
                              <span className="truncate text-[13px] font-semibold text-ink">{c.title}</span>
                            </div>
                            {c.shelfCode && (
                              <div className="mt-0.5 text-[11.5px] text-ink-muted font-mono">Giá {c.shelfCode}</div>
                            )}
                          </div>
                          <Status s={isHeldSelf ? 'RESERVED' : 'AVAILABLE'}>
                            {isHeldSelf ? 'Phiếu đặt' : 'Sẵn sàng'}
                          </Status>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
            <button className="btn h-11 flex-none" type="submit" disabled={!desk || !barcode.trim() || busyAdd}>
              <Plus className="h-4 w-4" />
              {busyAdd ? '...' : 'Thêm'}
            </button>
          </form>

          <div className="mb-2.5 mt-5 flex items-center justify-between border-b border-rule pb-2">
            <h2 className="text-[13px] font-semibold text-ink">Danh sách chờ lập phiếu</h2>
            <span className="font-mono text-[12px] text-ink-muted tabular">{items.length} bản</span>
          </div>

          {items.length ? (
            <ul className="space-y-2">
              {items.map((i) => (
                <li key={i.copyId} className="fade-in flex items-center gap-3 rounded-[3px] border border-ink/15 bg-canvas/55 p-3">
                  <BookCover id={i.titleId} isbn={i.isbn} title={i.title} size="sm" />
                  <div className="min-w-0 flex-1">
                    <div className="text-[14px] font-semibold leading-snug text-ink">{i.title}</div>
                    <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] text-ink-secondary tabular">
                      <span className="code">{i.barcode}</span>
                      <span>{i.docTypeLabel}</span>
                      <span className="inline-flex items-center gap-1 whitespace-nowrap"><CalendarDays className="h-3 w-3" />hạn {fmtDate(i.expectedDue)}</span>
                      {i.reservationCode && (
                        <span className="pill border border-brass-border bg-brass-bg text-brass">từ {i.reservationCode}</span>
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    className="btn-icon"
                    aria-label={`Gỡ ${i.barcode}`}
                    title="Gỡ khỏi danh sách"
                    onClick={() => { setItems(items.filter((x) => x.copyId !== i.copyId)); setMsg(null); }}
                  >
                    <X className="h-4 w-4" />
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <div className="flex items-center gap-3 rounded-[3px] border border-dashed border-ink/25 px-4 py-7 text-[13px] text-ink-muted">
              <PackageOpen className="h-5 w-5 text-ink-muted flex-none" />
              Chưa có bản sách nào trong lượt lập phiếu này.
            </div>
          )}

          <button
            type="button"
            className="btn-pri mt-5 h-11 w-full text-[14.5px]"
            disabled={busy || !desk || !items.length}
            onClick={confirm}
          >
            <CheckCircle2 className="h-4 w-4" />
            {busy ? 'Đang lưu...' : items.length ? `Xác nhận lập phiếu (${items.length} bản)` : 'Xác nhận lập phiếu mượn'}
          </button>
          {desk && items.length > 0 && (
            <p className="mt-2 text-center font-mono text-[11px] text-ink-muted">Mẹo: nhấn Ctrl + Enter để xác nhận nhanh</p>
          )}
        </div>
      </div>

      {confirmReset && (
        <Modal
          title="Xác nhận rời lượt lập phiếu"
          onClose={() => setConfirmReset(false)}
          footer={
            <>
              <button type="button" className="btn" onClick={() => setConfirmReset(false)}>Hủy</button>
              <button type="button" className="btn-danger" onClick={reset}>Xóa lượt hiện tại</button>
            </>
          }
        >
          <p className="text-[14px] text-ink">Danh sách hiện có <b>{items.length} bản sách</b> chưa lưu. Bạn có chắc muốn bắt đầu lượt mới?</p>
        </Modal>
      )}
    </>
  );
}
