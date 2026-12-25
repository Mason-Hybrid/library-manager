import { useEffect, useState } from 'react';
import { UserPlus, Pencil, Search, Users, GraduationCap, Presentation, Lock } from 'lucide-react';
import { api } from '../api/client';
import Head from '../components/Head';
import Msg, { fromError } from '../components/Msg';
import Status from '../components/Status';
import { Avatar, Empty, Modal, Stat } from '../components/ui';

const GROUP = { STUDENT: 'Sinh viên', LECTURER: 'Giảng viên' };
const CARD = { ACTIVE: 'Hoạt động', LOCKED: 'Bị khóa', EXPIRED: 'Hết hạn' };
const nextYear = () => { const d = new Date(); d.setFullYear(d.getFullYear() + 1); return d.toISOString().slice(0, 10); };
const EMPTY = { readerCode: '', fullName: '', email: '', readerGroup: 'STUDENT', cardStatus: 'ACTIVE', cardExpiry: nextYear() };

// UC-03: Quản lý hồ sơ độc giả; chỉ thu thập thông tin cần cho nghiệp vụ thư viện (Luật 91/2025/QH15)
export default function ReadersPage() {
  const [q, setQ] = useState('');
  const [rows, setRows] = useState([]);
  const [edit, setEdit] = useState(null);
  const [msg, setMsg] = useState(null);

  const load = () => api(`/api/readers?q=${encodeURIComponent(q)}`).then(setRows).catch((e) => setMsg(fromError(e)));
  useEffect(() => { const t = setTimeout(load, 200); return () => clearTimeout(t); }, [q]);

  const save = async () => {
    try {
      const d = edit.data;
      const r = edit.isNew ? await api('/api/readers', { method: 'POST', body: d }) : await api(`/api/readers/${d.readerId}`, { method: 'PUT', body: d });
      setMsg({ ok: true, message: `Đã lưu độc giả ${r.readerCode}.` }); setEdit(null); load();
    } catch (e) { setMsg(fromError(e)); }
  };
  const f = (k) => ({ id: 'r-' + k, value: edit.data[k] ?? '', onChange: (e) => setEdit({ ...edit, data: { ...edit.data, [k]: e.target.value } }) });
  const count = (fn) => rows.filter(fn).length;

  return (
    <>
      <Head title="Độc giả" lead="Mỗi độc giả có một mã duy nhất. Nhóm độc giả quyết định hạn mức; chỉ thẻ đang hoạt động và còn hạn mới được mượn hoặc đặt."
        actions={<button className="btn-pri" onClick={() => setEdit({ isNew: true, data: { ...EMPTY } })}><UserPlus className="h-4 w-4" />Thêm độc giả</button>} />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat icon={Users} value={rows.length} label="Độc giả" tone="green" />
        <Stat icon={GraduationCap} value={count((r) => r.readerGroup === 'STUDENT')} label="Sinh viên" tone="sky" />
        <Stat icon={Presentation} value={count((r) => r.readerGroup === 'LECTURER')} label="Giảng viên" tone="violet" />
        <Stat icon={Lock} value={count((r) => r.cardStatus !== 'ACTIVE')} label="Thẻ bị khóa hoặc hết hạn" tone="gray" />
      </div>
      <div className="relative mt-6 max-w-xl">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" />
        <input id="rq" className="input h-12 pl-10" aria-label="Tìm độc giả" placeholder="Tìm theo mã hoặc họ tên" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      <Msg m={msg} onClose={() => setMsg(null)} />
      {edit && (
        <Modal title={edit.isNew ? 'Thêm độc giả' : `Sửa độc giả ${edit.data.readerCode}`} onClose={() => setEdit(null)}
          footer={<><button className="btn" onClick={() => setEdit(null)}>Hủy</button><button className="btn-pri" onClick={save}>Lưu độc giả</button></>}>
          <div className="grid gap-4 sm:grid-cols-2">
            <div><label htmlFor="r-readerCode">Mã độc giả</label><input className="input" disabled={!edit.isNew} {...f('readerCode')} /></div>
            <div><label htmlFor="r-readerGroup">Nhóm độc giả</label><select className="input" {...f('readerGroup')}>{Object.entries(GROUP).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></div>
            <div className="sm:col-span-2"><label htmlFor="r-fullName">Họ tên</label><input className="input" {...f('fullName')} /></div>
            <div className="sm:col-span-2"><label htmlFor="r-email">Email</label><input className="input" {...f('email')} /></div>
            <div><label htmlFor="r-cardStatus">Trạng thái thẻ</label><select className="input" {...f('cardStatus')}>{Object.entries(CARD).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></div>
            <div><label htmlFor="r-cardExpiry">Thẻ hết hạn ngày</label><input type="date" className="input" {...f('cardExpiry')} /></div>
          </div>
        </Modal>
      )}
      {rows.length ? (
        <div className="table-wrap mt-4"><table className="w-full">
          <thead><tr><th>Độc giả</th><th>Email</th><th>Nhóm</th><th>Thẻ</th><th>Hết hạn</th><th /></tr></thead>
          <tbody>{rows.map((r) => (
            <tr key={r.readerId}>
              <td><div className="flex items-center gap-3"><Avatar name={r.fullName} id={r.readerCode} /><div><div className="font-semibold">{r.fullName}</div><div className="text-xs text-gray-500">{r.readerCode}</div></div></div></td>
              <td className="text-gray-600">{r.email}</td>
              <td><span className={`pill ${r.readerGroup === 'STUDENT' ? 'bg-sky-50 text-sky-700' : 'bg-violet-50 text-violet-700'}`}>{GROUP[r.readerGroup]}</span></td>
              <td><Status s={r.cardStatus === 'ACTIVE' ? 'OK' : 'BAD'}>{CARD[r.cardStatus]}</Status></td>
              <td className="text-gray-600">{new Date(r.cardExpiry).toLocaleDateString('vi-VN')}</td>
              <td className="text-right"><button className="btn btn-sm" onClick={() => setEdit({ isNew: false, data: { ...r } })}><Pencil className="h-4 w-4" />Sửa</button></td></tr>))}
          </tbody></table></div>
      ) : <Empty className="mt-4" icon={Users} title="Không tìm thấy độc giả" />}
    </>
  );
}
