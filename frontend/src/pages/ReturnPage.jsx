import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ScanLine, CheckCircle2, AlertOctagon, HelpCircle, Repeat, BookUp, AlarmClock, CalendarDays, Plus, X, PackageOpen } from '../components/icons';
import { api } from '../api/client';
import Head from '../components/Head';
import Msg, { fromError } from '../components/Msg';
import Status from '../components/Status';
import { Avatar, BookCover, Empty, LibEmblem, Modal, SearchInput, Segmented, SkeletonTable, Stat } from '../components/ui';
import { fmtDate, relativeDueLabel } from '../utils/format';

const norm = (s = '') => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[đĐ]/g, 'd').toLowerCase().trim();

const COND = [
  { value: 'AVAILABLE', label: 'Bình thường', icon: CheckCircle2, active: 'text-ok' },
  { value: 'DAMAGED', label: 'Hư hỏng', icon: AlertOctagon, active: 'text-warn' },
  { value: 'LOST', label: 'Mất', icon: HelpCircle, active: 'text-danger' },
];
const COND_LABEL = { AVAILABLE: 'Bình thường', DAMAGED: 'Hư hỏng', LOST: 'Mất' };

export default function ReturnPage() {
  const [sp, setSp] = useSearchParams();
  const [bc, setBc] = useState('');
  const [showDrop, setShowDrop] = useState(false);
  const [cond, setCond] = useState('AVAILABLE');
  const [queue, setQueue] = useState([]);
  const [msg, setMsg] = useState(null);
  const [loans, setLoans] = useState([]);
  const [status, setStatus] = useState('loading');
  const [filter, setFilter] = useState('');
  const onlyOverdue = sp.get('filter') === 'overdue';
  const [confirmSpecial, setConfirmSpecial] = useState(null);
  const [busyReturn, setBusyReturn] = useState(false);
  const [busyRenewId, setBusyRenewId] = useState(null);
  const bcRef = useRef(null);
  const formRef = useRef(null);

  const load = () => {
    setStatus((s) => (s === 'ready' ? s : 'loading'));
    api('/api/circulation/loans/active')
      .then((rows) => {
        setLoans(rows);
        setStatus('ready');
      })
      .catch((e) => {
        setMsg(fromError(e));
        setStatus('error');
      });
  };
  useEffect(() => { load(); }, []);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey) return;
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || document.activeElement?.isContentEditable) return;
      e.preventDefault();
      e.stopPropagation();
      requestAnimationFrame(() => bcRef.current?.focus());
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const setOverdueFilter = (on) => {
    const next = new URLSearchParams(sp);
    if (on) next.set('filter', 'overdue');
    else next.delete('filter');
    setSp(next, { replace: true });
  };

  const runBatch = async (entries) => {
    if (busyReturn || !entries.length) return;
    setBusyReturn(true);
    let okCount = 0;
    const succeeded = new Set();
    const errs = [];
    for (const entry of entries) {
      try {
        await api('/api/circulation/returns', { method: 'POST', body: { barcode: entry.barcode, condition: entry.condition } });
        okCount += 1;
        succeeded.add(entry.barcode);
      } catch (ex) {
        errs.push(`${entry.barcode}: ${ex.message}`);
      }
    }
    if (errs.length) {
      setMsg({ ok: false, message: `Đã trả ${okCount}/${entries.length} bản. Lỗi: ${errs.join('; ')}` });
    } else {
      setMsg({ ok: true, message: okCount === 1 ? `Đã ghi nhận trả bản sách ${entries[0].barcode}.` : `Đã ghi nhận trả thành công ${okCount} bản sách.` });
    }
    setBc('');
    setCond('AVAILABLE');
    if (succeeded.size > 0) {
      setQueue((prev) => prev.filter((x) => !succeeded.has(x.barcode)));
    }
    setBusyReturn(false);
    load();
    setTimeout(() => bcRef.current?.focus());
  };

  const addBarcodeToQueue = (rawBc, condition = cond) => {
    const target = String(rawBc || '').trim().toUpperCase();
    if (!target) return false;
    if (queue.some((x) => x.barcode === target)) {
      setMsg({ ok: false, message: `Bản sách ${target} đã có trong danh sách chờ trả.` });
      bcRef.current?.focus();
      return false;
    }
    const found = loans.find((l) => l.barcode === target);
    setQueue((prev) => [...prev, { barcode: target, condition, title: found?.title, readerCode: found?.readerCode, titleId: found?.titleId, isbn: found?.isbn }]);
    setBc('');
    setCond('AVAILABLE');
    setMsg(null);
    bcRef.current?.focus();
    return true;
  };

  const submitForm = (e) => {
    e.preventDefault();
    const target = bc.trim().toUpperCase();
    if (!target || busyReturn) return;
    if (queue.length > 0) {
      addBarcodeToQueue(target, cond);
      return;
    }
    const entries = [{ barcode: target, condition: cond }];
    if (cond === 'DAMAGED' || cond === 'LOST') {
      setConfirmSpecial(entries);
      return;
    }
    runBatch(entries);
  };

  const addToQueue = () => addBarcodeToQueue(bc, cond);

  const submitQueue = () => {
    if (!queue.length || busyReturn) return;
    if (queue.some((x) => x.condition === 'DAMAGED' || x.condition === 'LOST')) {
      setConfirmSpecial(queue);
      return;
    }
    runBatch(queue);
  };

  const renew = async (id) => {
    if (busyRenewId) return;
    setBusyRenewId(id);
    try {
      const r = await api(`/api/circulation/loans/${id}/renew`, { method: 'POST' });
      setMsg({ ok: true, message: r.message });
    } catch (e) {
      setMsg(fromError(e));
    } finally {
      setBusyRenewId(null);
      load();
    }
  };

  const pickRow = (barcode) => {
    setBc(barcode);
    formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    setTimeout(() => bcRef.current?.focus(), 180);
  };

  const current = loans.find((l) => l.barcode === bc.trim().toUpperCase());
  const over = loans.filter((l) => l.overdue);
  const queuedSet = new Set(queue.map((x) => x.barcode));
  const bcKw = norm(bc);
  const loanSuggestions = loans.filter((l) => {
    if (queuedSet.has(l.barcode)) return false;
    if (!bcKw) return true;
    return norm(`${l.barcode} ${l.title} ${l.readerCode} ${l.readerName} ${l.code}`).includes(bcKw);
  }).slice(0, 7);
  const k = filter.trim().toLowerCase();
  const shown = loans.filter((l) => {
    if (onlyOverdue && !l.overdue) return false;
    if (!k) return true;
    return [l.barcode, l.title, l.readerCode, l.readerName, l.code].some((f) => f?.toLowerCase().includes(k));
  });

  return (
    <>
      <Head
        title="Trả sách và gia hạn"
        lead="Quét mã bản sách và chọn tình trạng thực tế khi tiếp nhận tại quầy. Có thể trả từng cuốn hoặc gom nhiều cuốn vào cùng một lượt."
      />

      <div className="mb-5 grid grid-cols-2 gap-3.5 sm:grid-cols-3">
        <Stat icon={BookUp} value={status === 'loading' ? '-' : loans.length} label="Bản đang cho mượn" />
        <Stat
          icon={AlarmClock}
          value={status === 'loading' ? '-' : over.length}
          label="Phiếu quá hạn"
          warn={over.length > 0}
          to={over.length > 0 ? '/tra-sach?filter=overdue' : undefined}
        />
        <Stat icon={PackageOpen} value={queue.length} label="Đang trong lượt trả" />
      </div>

      <div className="grid items-start gap-5 lg:grid-cols-[1.15fr_1fr]">
        <form ref={formRef} className="card min-w-0 p-4 sm:p-6" onSubmit={submitForm}>
          <h2 className="section-title mb-4">
            <LibEmblem name="barcode" className="h-5 w-5 text-brand" />
            Ghi nhận trả sách
          </h2>
          <label htmlFor="rbc">Mã bản sách</label>
          <div className="flex gap-2">
            <div className="relative flex-1 min-w-0">
              <ScanLine className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
              <input
                id="rbc"
                ref={bcRef}
                autoComplete="off"
                className="input h-11 pl-10 font-mono text-[13.5px]"
                value={bc}
                onFocus={() => setShowDrop(true)}
                onBlur={() => setTimeout(() => setShowDrop(false), 160)}
                onKeyDown={(e) => { if (e.key === 'Escape') setShowDrop(false); }}
                onChange={(e) => { setBc(e.target.value); setShowDrop(true); }}
                placeholder="Mã bản sách (VD: BS0301, nhấn /)"
              />
              {showDrop && loanSuggestions.length > 0 && (
                <ul
                  role="listbox"
                  aria-label="Gợi ý bản sách đang mượn"
                  className="absolute left-0 right-0 top-full z-30 mt-1 max-h-64 overflow-y-auto rounded-[3px] border border-ink/25 bg-surface shadow-modal divide-y divide-rule"
                >
                  {loanSuggestions.map((l) => (
                    <li key={l.loanId}>
                      <button
                        type="button"
                        onMouseDown={(e) => {
                          e.preventDefault();
                          setShowDrop(false);
                          if (queue.length > 0) addBarcodeToQueue(l.barcode, cond);
                          else setBc(l.barcode);
                        }}
                        className="flex w-full items-center justify-between gap-2 px-3 py-2.5 text-left hover:bg-canvas transition cursor-pointer"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="code">{l.barcode}</span>
                            <span className="truncate text-[13px] font-semibold text-ink">{l.title}</span>
                          </div>
                          <div className="mt-0.5 text-[11.5px] text-ink-muted">
                            {l.readerName} ({l.readerCode})
                          </div>
                        </div>
                        {l.overdue ? <Status s="OVERDUE">Quá hạn</Status> : <Status s="ON_LOAN">Đang mượn</Status>}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            {queue.length === 0 && (
              <button type="button" className="btn h-11 flex-none" disabled={!bc.trim() || busyReturn} onClick={addToQueue}>
                <Plus className="h-4 w-4" />
                <span className="hidden sm:inline">Thêm lượt</span>
              </button>
            )}
          </div>

          {current && (
            <div className={`fade-in mt-3.5 flex items-center gap-3 rounded-[3px] border p-3.5 ${
              current.overdue ? 'border-danger-border bg-danger-bg/70' : 'border-ok-border bg-ok-bg'
            }`}>
              <BookCover id={current.titleId} isbn={current.isbn} title={current.title} size="sm" />
              <div className="min-w-0 flex-1">
                <div className="font-semibold text-ink">{current.title}</div>
                <div className="text-[13px] text-ink-secondary">
                  {current.readerName} (<span className="font-mono">{current.readerCode}</span>) · phiếu <span className="font-mono">{current.code}</span>
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-2 text-[12px] text-ink-secondary tabular">
                  <span>Hạn trả {fmtDate(current.dueAt)}</span>
                  {current.overdue && <Status s="OVERDUE">{relativeDueLabel(current.dueAt) || 'Quá hạn'}</Status>}
                </div>
              </div>
            </div>
          )}

          <div className="mt-4">
            <span className="mb-1.5 block text-[12.5px] font-semibold text-ink-secondary">Tình trạng sau khi trả</span>
            <Segmented value={cond} onChange={setCond} options={COND} ariaLabel="Tình trạng sau khi trả" fullWidth />
          </div>

          <button className="btn-pri mt-5 h-11 w-full text-[14.5px]" type="submit" disabled={!bc.trim() || busyReturn}>
            {queue.length > 0 ? <Plus className="h-4 w-4" /> : <CheckCircle2 className="h-4 w-4" />}
            {busyReturn ? 'Đang ghi nhận...' : queue.length > 0 ? 'Thêm vào lượt trả' : 'Ghi nhận trả ngay'}
          </button>
        </form>

        <div className="card min-w-0 p-4 sm:p-6">
          <div className="mb-4 flex items-center justify-between gap-2 border-b border-rule pb-2.5">
            <h2 className="flex items-center gap-2 font-display text-[20px] font-semibold text-ink">
              <PackageOpen className="h-5 w-5 text-brand" strokeWidth={1.75} />
              <span>Lượt trả nhiều cuốn</span>
              <span className="rounded-[2px] border border-ink/20 bg-subtle px-2 py-0.5 font-mono text-[11px] font-semibold tabular">
                {queue.length}
              </span>
            </h2>
            {queue.length > 0 && (
              <button type="button" className="btn-ghost btn-sm" onClick={() => setQueue([])}>Xóa hết</button>
            )}
          </div>

          {queue.length > 0 ? (
            <>
              <ul className="space-y-2">
                {queue.map((item) => (
                  <li key={item.barcode} className="flex flex-wrap items-center justify-between gap-2 rounded-[3px] border border-rule bg-canvas/70 px-3 py-2.5">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="code">{item.barcode}</span>
                        <span className="truncate text-[13px] font-medium text-ink">{item.title || 'Bản sách chờ kiểm tra'}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <select
                        aria-label={`Tình trạng bản ${item.barcode}`}
                        className="input min-h-[34px] w-auto py-1 text-[12px]"
                        value={item.condition}
                        onChange={(e) => setQueue((prev) => prev.map((x) => (x.barcode === item.barcode ? { ...x, condition: e.target.value } : x)))}
                      >
                        <option value="AVAILABLE">Bình thường</option>
                        <option value="DAMAGED">Hư hỏng</option>
                        <option value="LOST">Mất</option>
                      </select>
                      <button
                        type="button"
                        aria-label={`Gỡ ${item.barcode}`}
                        className="btn-icon"
                        onClick={() => setQueue((prev) => prev.filter((x) => x.barcode !== item.barcode))}
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
              <button type="button" className="btn-ink mt-4 h-11 w-full text-[14.5px]" disabled={busyReturn} onClick={submitQueue}>
                <CheckCircle2 className="h-4 w-4" />
                Xác nhận trả cả lượt ({queue.length} bản)
              </button>
            </>
          ) : (
            <div className="space-y-3">
              <div className="rounded-[3px] border border-dashed border-ink/25 bg-canvas/60 px-4 py-4 text-[13px] text-ink-secondary">
                Chưa có bản sách nào trong lượt trả gộp. Nhập mã và bấm "Thêm lượt" để gom nhiều cuốn trả cùng lúc.
              </div>
              {over.length > 0 && (
                <div>
                  <div className="mb-2 text-[12px] font-semibold text-danger">Ưu tiên quá hạn ({over.length})</div>
                  <ul className="space-y-1.5">
                    {over.slice(0, 3).map((l) => (
                      <li key={l.loanId} className="flex items-center justify-between gap-2 rounded-[3px] border border-danger-border bg-danger-bg/40 px-3 py-2">
                        <div className="min-w-0">
                          <div className="truncate text-[13px] font-medium text-ink">{l.title}</div>
                          <div className="font-mono text-[11px] text-ink-secondary">{l.barcode} · {l.readerCode}</div>
                        </div>
                        <button
                          type="button"
                          className="btn btn-sm flex-none"
                          onClick={() => addBarcodeToQueue(l.barcode, 'AVAILABLE')}
                        >
                          <Plus className="h-3.5 w-3.5" />
                          Thêm
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      <Msg m={msg} onClose={() => setMsg(null)} />

      <div className="mb-3.5 mt-8 flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="font-display text-[23px] font-semibold text-ink">Đang cho mượn</h2>
          <div className="flex gap-1.5" role="group" aria-label="Lọc trạng thái">
            <button
              type="button"
              aria-pressed={!onlyOverdue}
              onClick={() => setOverdueFilter(false)}
              className={`min-h-[34px] rounded-[2px] px-3 font-sans text-[12.5px] font-semibold cursor-pointer border ${
                !onlyOverdue ? 'bg-brand text-white border-brand' : 'bg-surface border-ink/20 text-ink-secondary hover:text-ink'
              }`}
            >
              Tất cả ({loans.length})
            </button>
            <button
              type="button"
              aria-pressed={onlyOverdue}
              onClick={() => setOverdueFilter(true)}
              className={`min-h-[34px] rounded-[2px] px-3 font-sans text-[12.5px] font-semibold cursor-pointer border ${
                onlyOverdue ? 'bg-danger text-white border-danger' : 'bg-surface border-ink/20 text-ink-secondary hover:text-ink'
              }`}
            >
              Quá hạn ({over.length})
            </button>
          </div>
        </div>
        <div className="w-full sm:w-80">
          <SearchInput
            value={filter}
            onChange={setFilter}
            placeholder="Lọc theo mã, tên sách, độc giả"
            ariaLabel="Lọc danh sách đang mượn"
          />
        </div>
      </div>

      {status === 'loading' ? (
        <SkeletonTable rows={5} cols={5} />
      ) : shown.length ? (
        <div className="table-wrap scroll-cue">
          <table className="w-full min-w-[660px] [&_th]:px-3 [&_td]:px-3">
            <thead>
              <tr><th>Tài liệu</th><th>Độc giả</th><th>Hạn trả</th><th>Gia hạn</th><th className="text-right">Thao tác</th></tr>
            </thead>
            <tbody>
              {shown.map((l) => (
                <tr key={l.loanId} className={l.overdue ? 'bg-danger-bg/30' : ''}>
                  <td className="min-w-[200px]">
                    <div className="font-medium text-ink leading-snug">{l.title}</div>
                    <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11.5px] text-ink-muted tabular">
                      <span className="code">{l.barcode}</span>
                      <span>phiếu {l.code}</span>
                    </div>
                  </td>
                  <td className="whitespace-nowrap">
                    <div className="flex items-center gap-2.5">
                      <Avatar name={l.readerName} id={l.readerCode} size={8} />
                      <div>
                        <div className="text-[13px] font-semibold text-ink">{l.readerName}</div>
                        <div className="font-mono text-[11px] text-ink-muted">{l.readerCode}</div>
                      </div>
                    </div>
                  </td>
                  <td className="whitespace-nowrap tabular">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="inline-flex items-center gap-1.5 text-[13px] text-ink-secondary">
                        <CalendarDays className="h-3.5 w-3.5 text-ink-muted" />
                        {fmtDate(l.dueAt)}
                      </span>
                      {l.overdue && <Status s="OVERDUE">Quá hạn</Status>}
                    </div>
                  </td>
                  <td className="whitespace-nowrap">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[12px] text-ink-muted tabular">{l.renewCount}/{l.maxRenewals}</span>
                      <button
                        type="button"
                        className="btn btn-sm"
                        disabled={l.overdue || l.renewCount >= l.maxRenewals || busyRenewId === l.loanId}
                        title={l.overdue ? 'Phiếu đã quá hạn, không thể gia hạn' : l.renewCount >= l.maxRenewals ? 'Đã hết lượt gia hạn' : undefined}
                        onClick={() => renew(l.loanId)}
                      >
                        <Repeat className="h-3.5 w-3.5" />
                        {busyRenewId === l.loanId ? '...' : 'Gia hạn'}
                      </button>
                    </div>
                  </td>
                  <td className="whitespace-nowrap text-right">
                    <button type="button" className="btn-pri btn-sm" onClick={() => pickRow(l.barcode)}>
                      Chọn trả
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <Empty
          icon={BookUp}
          title={loans.length ? 'Không có phiếu khớp bộ lọc' : 'Không có sách nào đang cho mượn'}
          action={(filter || onlyOverdue) && (
            <button type="button" className="btn" onClick={() => { setFilter(''); setOverdueFilter(false); }}>
              Xóa bộ lọc
            </button>
          )}
        />
      )}

      {confirmSpecial && (
        <Modal
          title="Xác nhận tình trạng bản sách đặc biệt"
          onClose={() => setConfirmSpecial(null)}
          footer={
            <>
              <button type="button" className="btn" onClick={() => setConfirmSpecial(null)}>Hủy</button>
              <button type="button" className="btn-danger" onClick={() => { const entries = confirmSpecial; setConfirmSpecial(null); runBatch(entries); }}>
                Xác nhận ghi nhận
              </button>
            </>
          }
        >
          <p className="text-[14px] text-ink">
            Các bản sách sau có tình trạng hư hỏng hoặc mất và sẽ không quay lại trạng thái Sẵn sàng:
          </p>
          <ul className="mt-3 space-y-1.5 text-[13.5px]">
            {confirmSpecial.filter((x) => x.condition !== 'AVAILABLE').map((x) => (
              <li key={x.barcode} className="flex items-center gap-2">
                <span className="code">{x.barcode}</span>
                <span className="font-semibold text-danger">{COND_LABEL[x.condition]}</span>
              </li>
            ))}
          </ul>
        </Modal>
      )}
    </>
  );
}
