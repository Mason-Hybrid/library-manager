import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, MapPin, BookOpen, Eye, SearchX, Library, BookCheck } from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../components/AuthContext';
import { BookCover, Empty } from '../components/ui';

const DOC = [['', 'Tất cả'], ['TEXTBOOK', 'Giáo trình'], ['REFERENCE', 'Tham khảo']];

// UC-01: Tra cứu tài liệu (Bảng 3.26)
export default function SearchPage() {
  const [q, setQ] = useState('');
  const [docType, setDocType] = useState('');
  const [rows, setRows] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [err, setErr] = useState(null);
  const { user } = useAuth();
  const nav = useNavigate();

  useEffect(() => {
    const t = setTimeout(() => {
      const p = new URLSearchParams();
      if (q) p.set('q', q);
      if (docType) p.set('docType', docType);
      api(`/api/titles?${p}`).then((r) => { setRows(r); setErr(null); }).catch((e) => setErr(e.message)).finally(() => setLoaded(true));
    }, 200);
    return () => clearTimeout(t);
  }, [q, docType]);

  const canBook = !user || user.role === 'READER';
  const book = (id) => nav(user ? `/dat-muon/${id}` : `/dang-nhap?next=/dat-muon/${id}`);   // Bảng 3.27
  const avail = rows.reduce((s, r) => s + (r.readOnlyOnly ? 0 : r.availableCount), 0);

  return (
    <>
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#05432b] via-[#06603c] to-[#00a862] px-6 py-9 text-white shadow-xl shadow-brand/20 sm:px-10 sm:py-11">
        <div className="pointer-events-none absolute -right-10 -top-16 h-64 w-64 rounded-full bg-white/10" />
        <div className="pointer-events-none absolute -bottom-24 right-40 h-56 w-56 rounded-full bg-white/5" />
        <div className="relative">
          <h2 className="text-3xl sm:text-4xl">Tìm sách trong thư viện</h2>
          <p className="mt-2 max-w-[60ch] text-emerald-50/85">Gõ tên sách, tác giả hoặc mã sách. Có dấu hay không dấu đều tìm được.</p>
          <div className="relative mt-6 max-w-3xl">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" />
            <label htmlFor="q" className="sr-only">Từ khóa</label>
            <input id="q" className="h-14 w-full rounded-2xl border-0 bg-white pl-12 pr-4 text-lg text-ink shadow-lg outline-none ring-4 ring-white/20 focus:ring-white/50"
              placeholder="Ví dụ: kien truc, Đặng Thị, T01" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-2" role="radiogroup" aria-label="Loại tài liệu">
            {DOC.map(([v, l]) => (
              <button key={v} role="radio" aria-checked={docType === v} onClick={() => setDocType(v)}
                className={`rounded-full px-4 py-1.5 text-sm font-semibold transition ${docType === v ? 'bg-white text-[#05432b]' : 'bg-white/10 text-white hover:bg-white/20'}`}>{l}</button>
            ))}
          </div>
          <div className="mt-7 flex flex-wrap gap-x-8 gap-y-3 text-sm">
            <div className="flex items-center gap-2"><Library className="h-5 w-5 text-emerald-200" /><b className="font-display text-xl">{rows.length}</b> đầu sách</div>
            <div className="flex items-center gap-2"><BookCheck className="h-5 w-5 text-emerald-200" /><b className="font-display text-xl">{avail}</b> bản đang sẵn sàng cho mượn</div>
          </div>
        </div>
      </section>

      {err && <p className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-red-700">{err}</p>}
      <div className="mb-3 mt-7 flex items-baseline justify-between">
        <p className="text-sm font-medium text-gray-500">{q ? <>Kết quả cho <b className="text-ink">“{q}”</b>: {rows.length} đầu sách</> : <>Tất cả đầu sách · {rows.length}</>}</p>
      </div>
      <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
        {rows.map((r) => {
          const t = r.title;
          const pct = r.borrowableCount ? (r.availableCount / r.borrowableCount) * 100 : 0;
          const out = !r.readOnlyOnly && r.availableCount === 0;
          return (
            <article key={t.titleId} className="card fade-in flex gap-4 p-4 transition hover:-translate-y-0.5 hover:shadow-md">
              <BookCover id={t.titleId} title={t.title} docType={t.docType} />
              <div className="flex min-w-0 flex-1 flex-col">
                <h3 className="text-lg leading-snug">{t.title}</h3>
                <div className="mt-0.5 text-sm text-gray-600">{t.authors}</div>
                <div className="mt-1 text-xs text-gray-400">Mã {t.titleId} · ISBN {t.isbn}</div>
                <div className="mt-2 flex items-start gap-1.5 text-sm text-gray-600"><MapPin className="mt-0.5 h-4 w-4 flex-none text-brand" /><span>{r.locations.join('; ')}</span></div>
                <div className="mt-auto pt-3">
                  {r.readOnlyOnly ? (
                    <div className="flex items-center gap-1.5 rounded-lg bg-sky-50 px-2.5 py-1.5 text-sm font-semibold text-sky-700"><Eye className="h-4 w-4" />Chỉ đọc tại chỗ</div>
                  ) : (
                    <>
                      <div className="flex items-baseline justify-between text-sm">
                        <span className={`font-semibold ${out ? 'text-red-600' : 'text-emerald-700'}`}>{out ? 'Đã hết bản' : 'Còn mượn được'}</span>
                        <span><b className="font-display text-lg">{r.availableCount}</b><span className="text-gray-400"> / {r.borrowableCount} bản</span></span>
                      </div>
                      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-gray-100"><div className={`h-full rounded-full ${out ? 'bg-red-400' : 'bg-brand'}`} style={{ width: `${Math.max(pct, out ? 0 : 6)}%` }} /></div>
                    </>
                  )}
                  {canBook && <button className={`${out || r.readOnlyOnly ? 'btn' : 'btn-pri'} btn-sm mt-3 w-full`} onClick={() => book(t.titleId)}><BookOpen className="h-4 w-4" />Đặt mượn</button>}
                </div>
              </div>
            </article>
          );
        })}
      </div>
      {loaded && !rows.length && !err && <Empty icon={SearchX} title="Không tìm thấy tài liệu phù hợp" hint="Thử từ khóa ngắn hơn, bỏ dấu, hoặc chọn lại loại tài liệu." />}
    </>
  );
}
