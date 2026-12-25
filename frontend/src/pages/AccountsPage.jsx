import { useEffect, useState } from 'react';
import { UserPlus, KeyRound, Lock, Unlock, ScrollText, Users } from 'lucide-react';
import { api } from '../api/client';
import { ROLE_LABEL } from '../components/AuthContext';
import Head from '../components/Head';
import Msg, { fromError } from '../components/Msg';
import Status from '../components/Status';
import { Avatar, Modal, Section, Stat } from '../components/ui';

const ACTION = {
  LOGIN: 'Đăng nhập', LOGIN_FAILED: 'Đăng nhập sai', LOGOUT: 'Đăng xuất', UPDATE_POLICY: 'Đổi quy định', CREATE_TITLE: 'Thêm đầu sách',
  UPDATE_TITLE: 'Sửa đầu sách', CREATE_COPY: 'Thêm bản sách', CREATE_READER: 'Thêm độc giả', CREATE_LOCATION: 'Thêm vị trí',
  LOCK_ACCOUNT: 'Khóa tài khoản', UNLOCK_ACCOUNT: 'Mở khóa tài khoản', RESET_PASSWORD: 'Đặt lại mật khẩu', CREATE_ACCOUNT: 'Tạo tài khoản',
  ASSIGN_ROLE: 'Đổi vai trò', UPDATE_COPY: 'Sửa bản sách', UPDATE_READER: 'Sửa độc giả', SET_BLOCK_OVERDUE: 'Chặn khi quá hạn',
};
const ROLE_TONE = { READER: 'bg-emerald-50 text-emerald-700', LIBRARIAN: 'bg-sky-50 text-sky-700', MANAGER: 'bg-violet-50 text-violet-700', ADMIN: 'bg-amber-50 text-amber-800' };
const label = (a) => { const [k, v] = a.split(':'); return (ACTION[k] || k) + (v ? ` (${v})` : ''); };

// UC-12: Quản lý tài khoản và phân quyền; UC-08 mức 3: nhật ký kiểm toán
export default function AccountsPage() {
  const [rows, setRows] = useState([]);
  const [readers, setReaders] = useState([]);
  const [audit, setAudit] = useState([]);
  const [form, setForm] = useState(null);
  const [pwFor, setPwFor] = useState(null);
  const [pw, setPw] = useState('');
  const [msg, setMsg] = useState(null);

  const load = () => Promise.all([api('/api/admin/accounts'), api('/api/readers'), api('/api/history/audit')])
    .then(([a, r, l]) => { setRows(a); setReaders(r); setAudit(l); }).catch((e) => setMsg(fromError(e)));
  useEffect(() => { load(); }, []);

  const run = async (fn, ok) => { try { await fn(); setMsg({ ok: true, message: ok }); load(); return true; } catch (e) { setMsg(fromError(e)); return false; } };
  const create = async () => {
    const ok = await run(() => api('/api/admin/accounts', { method: 'POST', body: { ...form, ...(form.role === 'READER' ? { readerId: form.readerId ? +form.readerId : null, displayName: readers.find((r) => r.readerId === +form.readerId)?.fullName } : { readerId: null }) } }),
      `Đã tạo tài khoản ${form.username}.`);
    if (ok) setForm(null);
  };
  const resetPw = async () => {
    const ok = await run(() => api(`/api/admin/accounts/${pwFor.accountId}/password`, { method: 'PUT', body: { password: pw } }), `Đã đặt lại mật khẩu cho ${pwFor.username}.`);
    if (ok) { setPwFor(null); setPw(''); }
  };
  const name = (id) => rows.find((a) => a.accountId === id)?.username || (id ? `#${id}` : '');
  const f = (k) => ({ id: 'a-' + k, value: form[k] ?? '', onChange: (e) => setForm({ ...form, [k]: e.target.value }) });

  return (
    <>
      <Head title="Tài khoản và phân quyền" lead="Cấp và khóa tài khoản; mỗi tài khoản có đúng một vai trò. Mật khẩu chỉ lưu dạng băm, mọi thao tác ở đây đều được ghi nhật ký."
        actions={<button className="btn-pri" onClick={() => setForm({ username: '', password: '', role: 'LIBRARIAN', readerId: '', displayName: '' })}><UserPlus className="h-4 w-4" />Tạo tài khoản</button>} />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat icon={Users} value={rows.length} label="Tài khoản" />
        {['READER', 'LIBRARIAN'].map((r) => <Stat key={r} icon={Users} value={rows.filter((a) => a.role === r).length} label={ROLE_LABEL[r]} tone={r === 'READER' ? 'teal' : 'sky'} />)}
        <Stat icon={Lock} value={rows.filter((a) => !a.active).length} label="Đang bị khóa" tone="gray" />
      </div>
      <Msg m={msg} onClose={() => setMsg(null)} />

      {form && (
        <Modal title="Tạo tài khoản" onClose={() => setForm(null)} footer={<><button className="btn" onClick={() => setForm(null)}>Hủy</button><button className="btn-pri" onClick={create}>Tạo tài khoản</button></>}>
          <div className="grid gap-4 sm:grid-cols-2">
            <div><label htmlFor="a-username">Tên đăng nhập</label><input className="input" {...f('username')} /></div>
            <div><label htmlFor="a-password">Mật khẩu (ít nhất 8 ký tự)</label><input type="password" className="input" {...f('password')} /></div>
            <div><label htmlFor="a-role">Vai trò</label><select className="input" {...f('role')}>{Object.entries(ROLE_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></div>
            {form.role === 'READER'
              ? <div><label htmlFor="a-readerId">Gắn với độc giả</label><select className="input" {...f('readerId')}><option value="">Chọn độc giả</option>{readers.map((r) => <option key={r.readerId} value={r.readerId}>{r.readerCode} · {r.fullName}</option>)}</select></div>
              : <div><label htmlFor="a-displayName">Tên hiển thị</label><input className="input" {...f('displayName')} /></div>}
          </div>
        </Modal>
      )}
      {pwFor && (
        <Modal title={`Đặt lại mật khẩu cho ${pwFor.username}`} onClose={() => setPwFor(null)} footer={<><button className="btn" onClick={() => setPwFor(null)}>Hủy</button><button className="btn-pri" onClick={resetPw}>Lưu mật khẩu</button></>}>
          <label htmlFor="newpw">Mật khẩu mới (ít nhất 8 ký tự)</label><input id="newpw" type="password" className="input" value={pw} onChange={(e) => setPw(e.target.value)} />
        </Modal>
      )}

      <div className="table-wrap mt-6"><table className="w-full">
        <thead><tr><th>Tài khoản</th><th>Vai trò</th><th>Trạng thái</th><th className="text-right">Thao tác</th></tr></thead>
        <tbody>{rows.map((a) => (
          <tr key={a.accountId} className={a.active ? '' : 'opacity-70'}>
            <td><div className="flex items-center gap-3"><Avatar name={a.displayName || a.username} id={a.username} /><div><div className="font-semibold">{a.displayName}</div><div className="text-xs text-gray-500">{a.username}</div></div></div></td>
            <td><select aria-label={`Vai trò của ${a.username}`} className={`rounded-full border-0 px-3 py-1.5 text-sm font-semibold ${ROLE_TONE[a.role]}`} value={a.role}
              onChange={(e) => run(() => api(`/api/admin/accounts/${a.accountId}/role`, { method: 'PUT', body: { role: e.target.value } }), `Đã đổi vai trò của ${a.username}.`)}>
              {Object.entries(ROLE_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></td>
            <td><Status s={a.active ? 'OK' : 'BAD'}>{a.active ? 'Hoạt động' : 'Đã khóa'}</Status></td>
            <td><div className="flex justify-end gap-2">
              <button className="btn btn-sm" onClick={() => { setPwFor(a); setPw(''); }}><KeyRound className="h-4 w-4" />Đặt lại mật khẩu</button>
              <button className={a.active ? 'btn-danger btn-sm' : 'btn btn-sm'} onClick={() => run(() => api(`/api/admin/accounts/${a.accountId}/active`, { method: 'PUT', body: { active: !a.active } }), `Đã ${a.active ? 'khóa' : 'mở khóa'} ${a.username}.`)}>
                {a.active ? <><Lock className="h-4 w-4" />Khóa</> : <><Unlock className="h-4 w-4" />Mở khóa</>}</button>
            </div></td>
          </tr>))}
        </tbody></table></div>

      <Section title="Nhật ký kiểm toán" icon={ScrollText} count={audit.length}>
        <div className="table-wrap"><table className="w-full text-[15px]">
          <thead><tr><th>Thời điểm</th><th>Tài khoản</th><th>Thao tác</th><th>Đối tượng</th><th>Địa chỉ IP</th></tr></thead>
          <tbody>{audit.map((l) => (
            <tr key={l.auditId}><td className="whitespace-nowrap text-gray-600">{new Date(l.occurredAt).toLocaleString('vi-VN')}</td><td className="font-medium">{name(l.accountId)}</td>
              <td><span className={`pill ${l.action.startsWith('LOGIN_FAILED') ? 'bg-red-50 text-red-700' : 'bg-gray-100 text-gray-700'}`}>{label(l.action)}</span></td>
              <td className="text-gray-600">{l.targetType} {l.targetId}</td><td><span className="code">{l.ipAddress}</span></td></tr>))}
          </tbody></table></div>
      </Section>
    </>
  );
}
