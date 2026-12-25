import { useEffect, useState } from 'react';
import { GraduationCap, Presentation, Save, Layers } from 'lucide-react';
import { api } from '../api/client';
import Head from '../components/Head';
import Msg, { fromError } from '../components/Msg';
import { Section, Switch } from '../components/ui';

const GROUP = { STUDENT: 'Sinh viên', LECTURER: 'Giảng viên' };
const GROUP_ICON = { STUDENT: GraduationCap, LECTURER: Presentation };
const DOC = { TEXTBOOK: 'Giáo trình', REFERENCE: 'Tham khảo' };
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const FIELDS = [['maxItems', 'Tối đa', 'cuốn', 1], ['loanDays', 'Thời hạn mượn', 'ngày', 1], ['maxRenewals', 'Số lần gia hạn', 'lần', 0], ['renewDays', 'Mỗi lần gia hạn', 'ngày', 1], ['holdHours', 'Giữ sách khi đặt', 'giờ', 1]];

// UC-09: Cấu hình quy định mượn trả, mỗi lần lưu tạo phiên bản mới (QAS-05)
export default function PolicyPage() {
  const [data, setData] = useState(null);
  const [form, setForm] = useState({});
  const [msg, setMsg] = useState(null);

  const load = () => api('/api/policies').then((d) => {
    setData(d);
    const f = {};
    d.current.forEach((c) => { f[c.readerGroup + c.docType] = { ...c.latest, effectiveFrom: today() }; });
    setForm(f);
  }).catch((e) => setMsg(fromError(e)));
  useEffect(() => { load(); }, []);

  const set = (k, field, v) => setForm({ ...form, [k]: { ...form[k], [field]: v } });
  const save = async (c) => {
    const f = form[c.readerGroup + c.docType];
    try {
      const p = await api('/api/policies', { method: 'POST', body: { readerGroup: c.readerGroup, docType: c.docType, maxItems: +f.maxItems, loanDays: +f.loanDays, maxRenewals: +f.maxRenewals, renewDays: +f.renewDays, holdHours: +f.holdHours, effectiveFrom: f.effectiveFrom } });
      setMsg({ ok: true, message: `Đã lưu quy định ${GROUP[p.readerGroup]} – ${DOC[p.docType]}, phiên bản ${p.version}.` });
      load();
    } catch (e) { setMsg(fromError(e)); }
  };
  const toggle = async (on) => {
    try { await api('/api/policies/block-overdue', { method: 'PUT', body: { enabled: on } }); setMsg({ ok: true, message: `Đã ${on ? 'bật' : 'tắt'} chặn khi còn sách quá hạn.` }); load(); }
    catch (e) { setMsg(fromError(e)); }
  };
  if (!data) return <Msg m={msg} />;

  return (
    <>
      <Head title="Quy định mượn trả" lead="Mỗi lần lưu tạo một phiên bản mới, phiên bản cũ được giữ nguyên. Phiếu mượn đã lập tiếp tục theo phiên bản lúc lập." />
      <Msg m={msg} onClose={() => setMsg(null)} />
      <div className="card mb-6 p-5"><Switch checked={data.blockOverdue} onChange={toggle} label="Chặn mượn khi còn sách quá hạn"
        hint="Khi bật, độc giả đang giữ sách quá hạn sẽ không đặt mượn trực tuyến hay lập phiếu tại quầy được." /></div>
      <div className="grid gap-5 lg:grid-cols-2">{data.current.map((c) => {
        const k = c.readerGroup + c.docType;
        const I = GROUP_ICON[c.readerGroup];
        const pending = c.latest.version !== c.applied.version;
        return (
          <div key={k} className="card p-6">
            <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className={`flex h-11 w-11 items-center justify-center rounded-2xl ${c.readerGroup === 'STUDENT' ? 'bg-sky-100 text-sky-700' : 'bg-violet-100 text-violet-700'}`}><I className="h-5 w-5" /></div>
                <div><h3 className="text-lg">{GROUP[c.readerGroup]}</h3><div className="muted">{DOC[c.docType]}</div></div>
              </div>
              <div className="text-right"><span className="tag">Đang áp dụng phiên bản {c.applied.version}</span>{pending && <div className="mt-1 text-xs font-medium text-amber-700">Phiên bản {c.latest.version} chờ đến ngày áp dụng</div>}</div>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {FIELDS.map(([f, l, unit, min]) => (
                <div key={f}>
                  <label htmlFor={k + f}>{l}</label>
                  <div className="relative">
                    <input id={k + f} type="number" min={min} className="input pr-12" value={form[k]?.[f] ?? ''} onChange={(e) => set(k, f, e.target.value)} />
                    <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm text-gray-400">{unit}</span>
                  </div>
                </div>
              ))}
              <div><label htmlFor={k + 'ef'}>Áp dụng từ</label><input id={k + 'ef'} type="date" className="input" value={form[k]?.effectiveFrom || ''} onChange={(e) => set(k, 'effectiveFrom', e.target.value)} /></div>
            </div>
            <button className="btn-pri mt-5 w-full" onClick={() => save(c)}><Save className="h-4 w-4" />Lưu thành phiên bản mới</button>
          </div>);
      })}</div>
      <Section title="Các phiên bản đã lưu" icon={Layers} count={data.versions.length}>
        <div className="table-wrap"><table className="w-full">
          <thead><tr><th>Nhóm – loại</th><th>Phiên bản</th><th>Tối đa</th><th>Ngày mượn</th><th>Gia hạn</th><th>Ngày gia hạn</th><th>Giữ sách</th><th>Áp dụng từ</th></tr></thead>
          <tbody>{data.versions.map((p) => (
            <tr key={p.policyId}><td className="font-medium">{GROUP[p.readerGroup]} – {DOC[p.docType]}</td><td><span className="tag">v{p.version}</span></td><td>{p.maxItems} cuốn</td><td>{p.loanDays} ngày</td><td>{p.maxRenewals} lần</td><td>{p.renewDays} ngày</td><td>{p.holdHours} giờ</td><td>{new Date(p.effectiveFrom).toLocaleDateString('vi-VN')}</td></tr>))}
          </tbody></table></div>
      </Section>
    </>
  );
}
