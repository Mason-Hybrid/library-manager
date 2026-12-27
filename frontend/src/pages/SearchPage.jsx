import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { MapPin, BookOpen, Eye, SearchX, LayoutGrid, List, Sparkles } from '../components/icons';
import { api } from '../api/client';
import { useAuth } from '../components/AuthContext';
import Status from '../components/Status';
import { BookCover, Empty, LibEmblem, Modal, SearchInput, SkeletonCards } from '../components/ui';
import { formatLocations } from '../utils/format';

const DOC = [['', 'Tất cả'], ['TEXTBOOK', 'Giáo trình'], ['REFERENCE', 'Tham khảo']];
const SORT_OPTS = [
  ['', 'Mặc định'],
  ['avail', 'Còn nhiều bản nhất'],
  ['year', 'Năm xuất bản mới'],
  ['title', 'Tên sách A - Z'],
];

const COPY_USAGE_LABEL = { BORROWABLE: 'Cho mượn về', READ_ONLY: 'Chỉ đọc tại chỗ' };

export default function SearchPage() {
  const [sp, setSp] = useSearchParams();
  const q = sp.get('q') || '';
  const docType = sp.get('docType') || '';
  const onlyAvailable = sp.get('avail') === '1';
  const view = sp.get('view') === 'table' ? 'table' : 'grid';
  const sort = sp.get('sort') || '';

  const [draftQ, setDraftQ] = useState(q);
  const [rows, setRows] = useState([]);
  const [status, setStatus] = useState('loading');
  const [err, setErr] = useState(null);
  const [detailRow, setDetailRow] = useState(null);
  const [holdings, setHoldings] = useState(null);
  const [holdingsLoading, setHoldingsLoading] = useState(false);
  const { user } = useAuth();
  const nav = useNavigate();
  const qRef = useRef(null);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey) return;
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || document.activeElement?.isContentEditable) return;
      e.preventDefault();
      e.stopPropagation();
      requestAnimationFrame(() => qRef.current?.focus());
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, []);

  const updateParams = (patch) => {
    const next = new URLSearchParams(sp);
    Object.entries(patch).forEach(([k, v]) => {
      if (!v) next.delete(k);
      else next.set(k, v);
    });
    setSp(next, { replace: true });
  };

  useEffect(() => {
    setDraftQ(q);
  }, [q]);

  useEffect(() => {
    const t = setTimeout(() => {
      if (draftQ !== q) updateParams({ q: draftQ });
    }, 220);
    return () => clearTimeout(t);
  }, [draftQ]);

  useEffect(() => {
    let active = true;
    setStatus('loading');
    const p = new URLSearchParams();
    if (q) p.set('q', q);
    if (docType) p.set('docType', docType);
    api(`/api/titles?${p}`)
      .then((r) => {
        if (!active) return;
        setRows(r);
        setErr(null);
        setStatus('ready');
      })
      .catch((e) => {
        if (!active) return;
        setErr(e.message);
        setStatus('error');
      });
    return () => { active = false; };
  }, [q, docType]);

  useEffect(() => {
    if (!detailRow) {
      setHoldings(null);
      setHoldingsLoading(false);
      return;
    }
    let active = true;
    setHoldingsLoading(true);
    setHoldings(null);
    api(`/api/titles/${encodeURIComponent(detailRow.title.titleId)}/holdings`)
      .then((d) => {
        if (!active) return;
        setHoldings(Array.isArray(d?.copies) ? d : null);
      })
      .catch(() => {
        if (!active) return;
        setHoldings(null);
      })
      .finally(() => {
        if (active) setHoldingsLoading(false);
      });
    return () => { active = false; };
  }, [detailRow]);

  const canBook = !user || user.role === 'READER';
  const book = (id) => nav(user ? `/dat-muon/${id}` : `/dang-nhap?next=/dat-muon/${id}`);
  const filtered = onlyAvailable ? rows.filter((r) => !r.readOnlyOnly && r.availableCount > 0) : rows;
  const shown = [...filtered].sort((a, b) => {
    if (sort === 'avail') return (b.readOnlyOnly ? -1 : b.availableCount) - (a.readOnlyOnly ? -1 : a.availableCount);
    if (sort === 'year') return (b.title.publishYear || 0) - (a.title.publishYear || 0);
    if (sort === 'title') return String(a.title.title || '').localeCompare(String(b.title.title || ''), 'vi');
    return 0;
  });
  const shownAvail = shown.reduce((s, r) => s + (r.readOnlyOnly ? 0 : r.availableCount), 0);
  const hasFilters = !!(q || docType || onlyAvailable || sort);
  const clearFilters = () => {
    setDraftQ('');
    updateParams({ q: '', docType: '', avail: '', sort: '' });
  };

  return (
    <>
      <section className="relative overflow-hidden rounded-[4px] border border-ink/25 bg-sidebar px-4 py-3.5 text-[#F5F2EB] shadow-card sm:px-8 sm:py-7">
        <img
          src="/assets/backgrounds/reading-room-hero-v2.jpg"
          alt="Không gian phòng đọc Thư viện Đại học"
          className="absolute inset-0 h-full w-full object-cover object-center brightness-[0.88] saturate-[1.04]"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0"
          style={{
            background: 'linear-gradient(102deg, rgba(20,24,30,0.88) 0%, rgba(22,26,32,0.72) 48%, rgba(24,22,19,0.34) 100%)',
          }}
        />

        <div className="relative">
          <div className="flex flex-col gap-2.5 sm:gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div className="min-w-0 flex-1 max-w-2xl">
              <h1 className="font-display text-[23px] sm:text-[38px] font-semibold leading-[1.12] tracking-[-0.015em] text-[#F5F2EB]">
                Danh mục tài liệu thư viện
              </h1>
              <p className="mt-2 hidden sm:block text-[14.5px] leading-relaxed text-[#EBE6DC]">
                Tra cứu theo tên sách, tác giả, ISBN hoặc mã đầu sách. Hỗ trợ tìm có dấu và không dấu.
              </p>
            </div>
            <div className="flex items-center gap-5 border-t border-white/15 pt-2 sm:gap-6 sm:rounded-[3px] sm:border sm:border-white/15 sm:bg-[#161C24]/55 sm:px-5 sm:py-3 sm:backdrop-blur-[4px]">
              <div className="flex items-baseline gap-1.5 sm:block">
                <div className="font-display text-[19px] sm:text-[32px] font-semibold leading-none text-[#F5F2EB] tabular">
                  {status === 'loading' ? '-' : shown.length}
                </div>
                <div className="font-sans text-[12px] font-medium text-[#E6DFD3] sm:mt-1">đầu sách</div>
              </div>
              <div className="flex items-baseline gap-1.5 sm:block">
                <div className="font-display text-[19px] sm:text-[32px] font-semibold leading-none text-[#F5F2EB] tabular">
                  {status === 'loading' ? '-' : shownAvail}
                </div>
                <div className="font-sans text-[12px] font-medium text-[#E6DFD3] sm:mt-1">bản sẵn sàng</div>
              </div>
            </div>
          </div>

          <div className="mt-3 sm:mt-5 max-w-3xl">
            <SearchInput
              id="q"
              inputRef={qRef}
              value={draftQ}
              onChange={setDraftQ}
              onSubmit={() => updateParams({ q: draftQ })}
              submitLabel="Tìm"
              placeholder="Tên sách, tác giả, ISBN... (nhấn /)"
              ariaLabel="Từ khóa tìm kiếm"
              inputClassName="h-10 sm:h-12 border-ink/40 bg-surface text-[14px] sm:text-[15px]"
            />
          </div>

          <div className="mt-2.5 sm:mt-4 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Loại tài liệu">
              {DOC.map(([v, l]) => {
                const active = docType === v;
                return (
                  <button
                    key={v}
                    type="button"
                    aria-pressed={active}
                    onClick={() => updateParams({ docType: v })}
                    className={`min-h-[34px] rounded-[2px] px-3 py-1 font-sans text-[12.5px] font-semibold transition cursor-pointer ${
                      active
                        ? 'bg-[#F2F2EE] text-ink border border-[#F2F2EE]'
                        : 'bg-[#142030]/70 border border-white/35 text-[#F2F2EE] hover:bg-white/15'
                    }`}
                  >
                    {l}
                  </button>
                );
              })}
            </div>
            <label className="mb-0 inline-flex min-h-[34px] cursor-pointer items-center gap-2 rounded-[2px] bg-[#142030]/70 px-3 py-1 text-[12.5px] font-medium text-[#F2F2EE] select-none border border-white/30">
              <input
                type="checkbox"
                checked={onlyAvailable}
                onChange={(e) => updateParams({ avail: e.target.checked ? '1' : '' })}
                className="h-4 w-4 rounded-[2px] border-white/40 accent-[#1E3A5F]"
              />
              Chỉ hiện còn bản
            </label>
            <Link
              to={draftQ.trim() ? `/tro-ly-ai?q=${encodeURIComponent(draftQ.trim())}` : '/tro-ly-ai'}
              className="inline-flex min-h-[34px] items-center gap-1.5 rounded-[2px] border border-white/40 bg-[#142030]/80 px-3 py-1 font-sans text-[12.5px] font-semibold text-[#F2F2EE] hover:bg-white/15 transition whitespace-nowrap"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Hỏi Trợ lý AI
            </Link>
          </div>
        </div>
      </section>

      {err && (
        <p role="alert" className="mt-4 rounded-[3px] border border-danger-border bg-danger-bg px-4 py-3 text-[14px] text-danger">
          {err}
        </p>
      )}

      <div className="mb-3 mt-4 sm:mb-4 sm:mt-6 flex flex-wrap items-center justify-between gap-2.5 border-b border-ink/20 pb-2.5 sm:pb-3">
        <div className="flex items-center gap-2.5">
          <LibEmblem name="books" className="h-5 w-5 text-brand" />
          <h2 className="font-sans text-[14px] font-semibold tracking-normal text-ink">
            {q ? (
              <>Kết quả cho <span className="text-brand">"{q}"</span>: <span className="font-mono tabular">{shown.length}</span> đầu sách</>
            ) : (
              <>Danh mục hiện hành · <span className="font-mono tabular">{status === 'loading' ? '...' : shown.length}</span> đầu sách</>
            )}
          </h2>
          {hasFilters && (
            <button type="button" onClick={clearFilters} className="btn-ghost btn-sm text-brand">
              Xóa lọc
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Sắp xếp kết quả"
            value={sort}
            onChange={(e) => updateParams({ sort: e.target.value })}
            className="input min-h-[38px] sm:min-h-[36px] w-auto py-1 text-[12.5px] font-medium"
          >
            {SORT_OPTS.map(([v, l]) => <option key={v || 'default'} value={v}>{l}</option>)}
          </select>

          <div className="inline-flex items-center gap-1 rounded-[3px] border border-ink/20 bg-subtle p-1" role="group" aria-label="Chế độ hiển thị">
            <button
              type="button"
              aria-pressed={view === 'grid'}
              onClick={() => updateParams({ view: '' })}
              className={`inline-flex min-h-[38px] sm:min-h-[32px] items-center gap-1.5 rounded-[2px] px-3 py-1 text-[12px] font-semibold transition cursor-pointer ${
                view === 'grid' ? 'bg-brand text-white border border-brand' : 'text-ink-secondary hover:text-ink border border-transparent'
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              Dạng kệ bìa
            </button>
            <button
              type="button"
              aria-pressed={view === 'table'}
              onClick={() => updateParams({ view: 'table' })}
              className={`inline-flex min-h-[38px] sm:min-h-[32px] items-center gap-1.5 rounded-[2px] px-3 py-1 text-[12px] font-semibold transition cursor-pointer ${
                view === 'table' ? 'bg-brand text-white border border-brand' : 'text-ink-secondary hover:text-ink border border-transparent'
              }`}
            >
              <List className="h-3.5 w-3.5" />
              Dạng mục lục
            </button>
          </div>
        </div>
      </div>

      {status === 'loading' ? (
        <SkeletonCards count={6} />
      ) : view === 'grid' ? (
        <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
          {shown.map((r) => {
            const t = r.title;
            const pct = r.borrowableCount ? (r.availableCount / r.borrowableCount) * 100 : 0;
            const out = !r.readOnlyOnly && r.availableCount === 0;
            const shortLocs = formatLocations(r.locations);
            return (
              <article
                key={t.titleId}
                className="card fade-in flex gap-3.5 sm:gap-4 p-3.5 sm:p-4 transition duration-150 hover:border-ink/40 hover:shadow-card-hover"
              >
                <button
                  type="button"
                  onClick={() => setDetailRow(r)}
                  className="group flex-none cursor-pointer rounded-[2px] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                  aria-label={`Xem chi tiết ${t.title}`}
                >
                  <BookCover id={t.titleId} isbn={t.isbn} title={t.title} authors={t.authors} publishYear={t.publishYear} docType={t.docType} size="responsive" className="group-hover:-translate-y-0.5" />
                </button>
                <div className="flex min-w-0 flex-1 flex-col">
                  <div className="flex items-center justify-between gap-2 border-b border-rule pb-1.5">
                    <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold text-ink tabular">
                      <span className={`h-1.5 w-1.5 rounded-[1px] ${r.readOnlyOnly ? 'bg-readonly-bar' : out ? 'bg-danger' : 'bg-ok'}`} aria-hidden="true" />
                      {t.titleId}
                    </span>
                    <span className="font-sans text-[12px] font-medium text-ink-secondary">
                      {t.docType === 'TEXTBOOK' ? 'Giáo trình' : 'Tham khảo'}
                    </span>
                  </div>
                  <h3 className="mt-2 font-display text-[17.5px] sm:text-[19px] font-semibold leading-[1.2] text-ink">
                    <button
                      type="button"
                      onClick={() => setDetailRow(r)}
                      className="text-left hover:text-brand transition cursor-pointer"
                    >
                      {t.title}
                    </button>
                  </h3>
                  <div className="mt-1 text-[13px] font-medium text-ink-secondary">{t.authors}</div>
                  <div className="mt-1 flex flex-wrap items-center gap-x-2 font-mono text-[11px] text-ink-muted tabular">
                    <span className="whitespace-nowrap">ISBN {t.isbn}</span>
                    {t.publishYear && <span>· {t.publishYear}</span>}
                  </div>
                  <div className="mt-2 flex items-start gap-1.5 text-[12px] leading-snug text-ink-secondary">
                    <MapPin className="mt-0.5 h-3.5 w-3.5 flex-none text-ink-muted" strokeWidth={1.85} />
                    <span className="line-clamp-2">{shortLocs || 'Chưa có bản sách trên giá'}</span>
                  </div>

                  <div className="mt-auto pt-3">
                    {r.readOnlyOnly ? (
                      <div className="flex items-center gap-1.5 rounded-[2px] border border-readonly-border bg-readonly-bg px-2.5 py-1.5 font-sans text-[12px] font-semibold text-readonly">
                        <Eye className="h-3.5 w-3.5 flex-none" strokeWidth={1.85} />
                        Chỉ đọc tại chỗ
                      </div>
                    ) : (
                      <>
                        <div className="flex items-baseline justify-between text-[12px]">
                          <span className={`font-semibold ${out ? 'text-danger' : 'text-ok'}`}>
                            {out ? 'Đã hết bản' : 'Còn bản mượn'}
                          </span>
                          <span className="tabular">
                            <span className="font-mono text-[13.5px] font-semibold text-ink">{r.availableCount}</span>
                            <span className="text-ink-muted"> / {r.borrowableCount} bản</span>
                          </span>
                        </div>
                        <div className="mt-1.5 h-1.5 overflow-hidden rounded-[2px] border border-ink/10 bg-subtle">
                          <div
                            className={`h-full ${out ? 'bg-danger' : 'bg-ok'}`}
                            style={{ width: `${Math.max(pct, out ? 0 : 8)}%` }}
                          />
                        </div>
                      </>
                    )}
                    <div className={`mt-2.5 grid gap-2 ${canBook && !r.readOnlyOnly ? 'grid-cols-[auto_1fr]' : 'grid-cols-1'}`}>
                      <button
                        type="button"
                        className="btn btn-sm"
                        onClick={() => setDetailRow(r)}
                      >
                        Chi tiết
                      </button>
                      {canBook && !r.readOnlyOnly && (
                        out ? (
                          <button type="button" disabled className="btn btn-sm w-full">
                            Tạm hết bản
                          </button>
                        ) : (
                          <button
                            type="button"
                            className="btn-pri btn-sm w-full"
                            onClick={() => book(t.titleId)}
                          >
                            <BookOpen className="h-3.5 w-3.5" strokeWidth={1.85} />
                            Đặt mượn
                          </button>
                        )
                      )}
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="fade-in">
          <div className="md:hidden divide-y divide-rule rounded-[4px] border border-ink/20 bg-surface shadow-card">
            {shown.map((r) => {
              const t = r.title;
              const out = !r.readOnlyOnly && r.availableCount === 0;
              return (
                <div key={t.titleId} className="p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-mono text-[11px] font-semibold text-ink-muted tabular">
                        {t.titleId} · {t.docType === 'TEXTBOOK' ? 'Giáo trình' : 'Tham khảo'} · {t.publishYear}
                      </div>
                      <button
                        type="button"
                        onClick={() => setDetailRow(r)}
                        className="mt-1 text-left font-display text-[17px] font-semibold leading-snug text-ink hover:text-brand cursor-pointer"
                      >
                        {t.title}
                      </button>
                      <div className="mt-0.5 text-[12.5px] text-ink-secondary">{t.authors}</div>
                    </div>
                    {r.readOnlyOnly ? (
                      <Status s="READ_ONLY">Tại chỗ</Status>
                    ) : (
                      <span className={`flex-none font-mono text-[12.5px] font-semibold tabular ${out ? 'text-danger' : 'text-ok'}`}>
                        {r.availableCount}/{r.borrowableCount}
                      </span>
                    )}
                  </div>
                  <div className="mt-2 flex items-start gap-1.5 text-[12px] text-ink-secondary">
                    <MapPin className="mt-0.5 h-3.5 w-3.5 flex-none text-ink-muted" />
                    <span>{formatLocations(r.locations)}</span>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button type="button" className="btn btn-sm flex-1" onClick={() => setDetailRow(r)}>
                      Chi tiết
                    </button>
                    {canBook && !r.readOnlyOnly && (
                      out ? (
                        <button type="button" disabled className="btn btn-sm flex-1">Tạm hết</button>
                      ) : (
                        <button type="button" className="btn-pri btn-sm flex-1" onClick={() => book(t.titleId)}>
                          Đặt mượn
                        </button>
                      )
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="hidden md:block table-wrap scroll-cue">
            <table className="w-full min-w-[760px]">
              <thead>
                <tr>
                  <th className="w-[40%] min-w-[290px]">Tài liệu</th>
                  <th>Loại</th>
                  <th>Vị trí giá</th>
                  <th className="text-right">Tình trạng</th>
                  <th className="text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {shown.map((r) => {
                  const t = r.title;
                  const out = !r.readOnlyOnly && r.availableCount === 0;
                  return (
                    <tr key={t.titleId}>
                      <td>
                        <div className="flex items-center gap-3.5">
                          <button
                            type="button"
                            onClick={() => setDetailRow(r)}
                            className="flex-none cursor-pointer rounded-[2px]"
                            aria-label={`Xem chi tiết ${t.title}`}
                          >
                            <BookCover id={t.titleId} isbn={t.isbn} title={t.title} docType={t.docType} size="sm" />
                          </button>
                          <div className="min-w-0">
                            <button
                              type="button"
                              onClick={() => setDetailRow(r)}
                              className="text-left font-display text-[17px] font-semibold text-ink leading-snug hover:text-brand cursor-pointer"
                            >
                              {t.title}
                            </button>
                            <div className="text-[12.5px] text-ink-secondary">{t.authors}</div>
                            <div className="mt-0.5 flex flex-wrap items-center gap-x-2 font-mono text-[11px] text-ink-muted tabular">
                              <span>{t.titleId}</span>
                              <span className="whitespace-nowrap">ISBN {t.isbn}</span>
                              <span>{t.publishYear}</span>
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="whitespace-nowrap text-[13px] text-ink-secondary">
                        {t.docType === 'TEXTBOOK' ? 'Giáo trình' : 'Tham khảo'}
                      </td>
                      <td className="text-[13px] text-ink-secondary">{formatLocations(r.locations)}</td>
                      <td className="whitespace-nowrap text-right">
                        {r.readOnlyOnly ? (
                          <Status s="READ_ONLY">Chỉ đọc tại chỗ</Status>
                        ) : (
                          <span className={`font-mono text-[13px] font-semibold tabular ${out ? 'text-danger' : 'text-ok'}`}>
                            {r.availableCount}/{r.borrowableCount} bản
                          </span>
                        )}
                      </td>
                      <td className="text-right whitespace-nowrap">
                        <div className="flex justify-end gap-1.5">
                          <button type="button" className="btn btn-sm" onClick={() => setDetailRow(r)}>
                            Chi tiết
                          </button>
                          {canBook && !r.readOnlyOnly && (
                            out ? (
                              <button type="button" disabled className="btn btn-sm">Tạm hết</button>
                            ) : (
                              <button type="button" className="btn-pri btn-sm" onClick={() => book(t.titleId)}>
                                Đặt mượn
                              </button>
                            )
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {detailRow && (
        <Modal
          title={detailRow.title.title}
          onClose={() => setDetailRow(null)}
          wide
          footer={
            <>
              <button type="button" className="btn" onClick={() => setDetailRow(null)}>Đóng</button>
              {canBook && !detailRow.readOnlyOnly && detailRow.availableCount > 0 && (
                <button
                  type="button"
                  className="btn-pri"
                  onClick={() => {
                    const id = detailRow.title.titleId;
                    setDetailRow(null);
                    book(id);
                  }}
                >
                  <BookOpen className="h-4 w-4" />
                  Đặt mượn
                </button>
              )}
            </>
          }
        >
          <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
            <BookCover
              id={detailRow.title.titleId}
              isbn={detailRow.title.isbn}
              title={detailRow.title.title}
              authors={detailRow.title.authors}
              publishYear={detailRow.title.publishYear}
              docType={detailRow.title.docType}
              size="lg"
              className="mx-auto sm:mx-0"
            />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="tag">{detailRow.title.docType === 'TEXTBOOK' ? 'Giáo trình' : 'Tham khảo'}</span>
                <span className="code">{detailRow.title.titleId}</span>
                {detailRow.readOnlyOnly ? (
                  <Status s="READ_ONLY">Chỉ đọc tại chỗ</Status>
                ) : detailRow.availableCount > 0 ? (
                  <Status s="AVAILABLE">Còn {detailRow.availableCount}/{detailRow.borrowableCount} bản</Status>
                ) : (
                  <Status s="OVERDUE">Tạm hết bản mượn</Status>
                )}
              </div>

              <dl className="mt-4 divide-y divide-rule border-y border-rule text-[13.5px]">
                <div className="flex justify-between gap-4 py-2">
                  <dt className="text-ink-muted flex-none">Tác giả</dt>
                  <dd className="text-right font-medium text-ink">{detailRow.title.authors}</dd>
                </div>
                <div className="flex justify-between gap-4 py-2">
                  <dt className="text-ink-muted flex-none">Nhà xuất bản</dt>
                  <dd className="text-right text-ink">{detailRow.title.publisher || '-'}</dd>
                </div>
                <div className="flex justify-between gap-4 py-2">
                  <dt className="text-ink-muted flex-none">Năm xuất bản</dt>
                  <dd className="text-right font-mono tabular text-ink">{detailRow.title.publishYear || '-'}</dd>
                </div>
                <div className="flex justify-between gap-4 py-2">
                  <dt className="text-ink-muted flex-none">ISBN</dt>
                  <dd className="text-right font-mono tabular text-ink whitespace-nowrap">{detailRow.title.isbn || '-'}</dd>
                </div>
                <div className="flex justify-between gap-4 py-2">
                  <dt className="text-ink-muted flex-none">Vị trí</dt>
                  <dd className="text-right text-ink-secondary">{formatLocations(detailRow.locations)}</dd>
                </div>
              </dl>
            </div>
          </div>

          <div className="mt-6">
            <h3 className="mb-2.5 font-display text-[19px] font-semibold text-ink">Tình trạng từng bản sách</h3>
            {holdingsLoading ? (
              <p className="muted py-3">Đang tải danh sách bản sách...</p>
            ) : holdings?.copies?.length ? (
              <div className="table-wrap scroll-cue shadow-none">
                <table className="w-full min-w-[540px] [&_th]:px-3 [&_td]:px-3">
                  <thead>
                    <tr>
                      <th>Mã bản</th>
                      <th>Chế độ</th>
                      <th>Vị trí giá</th>
                      <th>Trạng thái</th>
                      <th>Ghi chú</th>
                    </tr>
                  </thead>
                  <tbody>
                    {holdings.copies.map((c) => (
                      <tr key={c.copyId}>
                        <td><span className="code">{c.barcode}</span></td>
                        <td className="whitespace-nowrap text-[13px] text-ink-secondary">
                          {COPY_USAGE_LABEL[c.usageMode] || c.usageMode}
                        </td>
                        <td className="text-[13px] text-ink-secondary">
                          {c.location ? `${c.location.shelfCode} - ${c.location.room}` : '-'}
                        </td>
                        <td className="whitespace-nowrap">
                          <Status s={c.displayStatus || c.status}>{c.statusLabel}</Status>
                        </td>
                        <td className="text-[12.5px] text-ink-secondary whitespace-nowrap">
                          {c.status === 'BORROWED' && c.expectedDue
                            ? (c.overdue ? `Quá hạn (hạn ${c.expectedDue})` : `Dự kiến trả ${c.expectedDue}`)
                            : c.status === 'RESERVED' && c.holdExpiresAt
                              ? `Giữ đến ${c.holdExpiresAt}`
                              : c.usageMode === 'READ_ONLY'
                                ? 'Đọc tại phòng'
                                : '-'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="rounded-[3px] border border-rule bg-canvas/60 px-4 py-3 text-[13px] text-ink-secondary">
                Vị trí lưu trữ: {formatLocations(detailRow.locations) || 'Liên hệ quầy mượn trả'}.
              </div>
            )}
          </div>
        </Modal>
      )}

      {status === 'ready' && !shown.length && !err && (
        <Empty
          className="mt-4"
          icon={SearchX}
          emblem="book-open-text"
          title="Không tìm thấy tài liệu phù hợp"
          hint="Thử từ khóa ngắn hơn, bỏ dấu tiếng Việt hoặc xóa bộ lọc hiện tại."
          action={hasFilters && (
            <button type="button" onClick={clearFilters} className="btn-pri">
              Xóa bộ lọc
            </button>
          )}
        />
      )}
    </>
  );
}
