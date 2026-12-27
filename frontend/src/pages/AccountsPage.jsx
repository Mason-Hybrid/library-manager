import { useEffect, useState } from 'react';
import { UserPlus, KeyRound, Lock, Unlock, ScrollText, Users, ShieldCheck, GraduationCap } from '../components/icons';
import { api } from '../api/client';
import { ROLE_LABEL, useAuth } from '../components/AuthContext';
import Head from '../components/Head';
import Msg, { fromError } from '../components/Msg';
import Status from '../components/Status';
import { Avatar, Modal, SearchInput, Section, SkeletonTable, Stat } from '../components/ui';
import { fmtAuditTarget, fmtDateTime, fmtEnumValue } from '../utils/format';

const ACTION = {
  LOGIN: 'Đăng nhập',
  LOGIN_FAILED: 'Đăng nhập sai',
  LOGOUT: 'Đăng xuất',
  UPDATE_POLICY: 'Đổi quy định',
  CREATE_TITLE: 'Thêm đầu sách',
  UPDATE_TITLE: 'Sửa đầu sách',
  CREATE_COPY: 'Thêm bản sách',
  CREATE_READER: 'Thêm độc giả',
  CREATE_LOCATION: 'Thêm vị trí',
  LOCK_ACCOUNT: 'Khóa tài khoản',
  UNLOCK_ACCOUNT: 'Mở khóa tài khoản',
  RESET_PASSWORD: 'Đặt lại mật khẩu',
  CREATE_ACCOUNT: 'Tạo tài khoản',
  ASSIGN_ROLE: 'Đổi vai trò',
  UPDATE_COPY: 'Sửa bản sách',
  UPDATE_READER: 'Sửa độc giả',
  SET_BLOCK_OVERDUE: 'Chặn khi quá hạn',
  IMPORT_DATA: 'Nhập dữ liệu cũ',
};

const AUDIT_PAGE = 20;

const label = (a) => {
  const [k, v] = String(a || '').split(':');
  return (ACTION[k] || k) + (v ? ` (${fmtEnumValue(v)})` : '');
};

export default function AccountsPage() {
  const { user } = useAuth();
  const [rows, setRows] = useState([]);
  const [readers, setReaders] = useState([]);
  const [audit, setAudit] = useState([]);
  const [status, setStatus] = useState('loading');
  const [auditQ, setAuditQ] = useState('');
  const [auditShown, setAuditShown] = useState(AUDIT_PAGE);
  const [form, setForm] = useState(null);
  const [formErr, setFormErr] = useState(null);
  const [pwFor, setPwFor] = useState(null);
  const [pw, setPw] = useState('');
  const [pwErr, setPwErr] = useState(null);
  const [confirmAction, setConfirmAction] = useState(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);

  const load = () => {
    setStatus((s) => (s === 'ready' ? s : 'loading'));
    Promise.all([api('/api/admin/accounts'), api('/api/readers'), api('/api/history/audit')])
      .then(([a, r, l]) => {
        setRows(a);
        setReaders(r);
        setAudit(l);
        setStatus('ready');
      })
      .catch((e) => { setMsg(fromError(e)); setStatus('error'); });
  };
  useEffect(() => { load(); }, []);

  const create = async (e) => {
    e.preventDefault();
    if (busy) return;
    if (!form.username.trim() || form.password.length < 8) {
      setFormErr({ ok: false, message: 'Tên đăng nhập không được trống và mật khẩu tối thiểu 8 ký tự.' });
      return;
    }
    if (form.role === 'READER' && !form.readerId) {
      setFormErr({ ok: false, message: 'Vui lòng chọn hồ sơ độc giả để gắn với tài khoản.' });
      return;
    }
    setBusy(true);
    setFormErr(null);
    try {
      await api('/api/admin/accounts', {
        method: 'POST',
        body: {
          ...form,
          ...(form.role === 'READER'
            ? { readerId: +form.readerId, displayName: readers.find((r) => r.readerId === +form.readerId)?.fullName }
            : { readerId: null }),
        },
      });
      setMsg({ ok: true, message: `Đã tạo tài khoản ${form.username}.` });
      setForm(null);
      load();
    } catch (ex) {
      setFormErr(fromError(ex));
    } finally {
      setBusy(false);
    }
  };

  const resetPw = async (e) => {
    e.preventDefault();
    if (busy) return;
    if (pw.length < 8) {
      setPwErr({ ok: false, message: 'Mật khẩu mới tối thiểu 8 ký tự.' });
      return;
    }
    setBusy(true);
    setPwErr(null);
    try {
      await api(`/api/admin/accounts/${pwFor.accountId}/password`, { method: 'PUT', body: { password: pw } });
      setMsg({ ok: true, message: `Đã đặt lại mật khẩu cho ${pwFor.username}.` });
      setPwFor(null);
      setPw('');
      load();
    } catch (ex) {
      setPwErr(fromError(ex));
    } finally {
      setBusy(false);
    }
  };

  const runConfirmed = async () => {
    if (!confirmAction || busy) return;
    const act = confirmAction;
    setConfirmAction(null);
    setBusy(true);
    try {
      if (act.type === 'role') {
        await api(`/api/admin/accounts/${act.account.accountId}/role`, { method: 'PUT', body: { role: act.nextRole } });
        setMsg({ ok: true, message: `Đã đổi vai trò của ${act.account.username} sang ${ROLE_LABEL[act.nextRole]}.` });
      } else {
        await api(`/api/admin/accounts/${act.account.accountId}/active`, { method: 'PUT', body: { active: !act.account.active } });
        setMsg({ ok: true, message: `Đã ${act.account.active ? 'khóa' : 'mở khóa'} tài khoản ${act.account.username}.` });
      }
      load();
    } catch (ex) {
      setMsg(fromError(ex));
    } finally {
      setBusy(false);
    }
  };

  const name = (id) => rows.find((a) => a.accountId === id)?.username || (id ? `#${id}` : '-');
  const f = (k) => ({ id: `a-${k}`, value: form[k] ?? '', onChange: (e) => setForm({ ...form, [k]: e.target.value }) });
  const unlinkedReaders = readers.filter((r) => !rows.some((a) => a.readerId === r.readerId));
  const staffCount = rows.filter((a) => a.role !== 'READER').length;
  const readerCount = rows.filter((a) => a.role === 'READER').length;
  const lockedCount = rows.filter((a) => !a.active).length;

  const kw = auditQ.trim().toLowerCase();
  const filteredAudit = audit.filter((l) => {
    if (!kw) return true;
    return [name(l.accountId), label(l.action), fmtAuditTarget(l.targetType, l.targetId), l.ipAddress]
      .some((x) => String(x || '').toLowerCase().includes(kw));
  });

  return (
    <>
      <Head
        title="Tài khoản và phân quyền"
        lead="Quản lý tài khoản đăng nhập, phân quyền vai trò và nhật ký truy cập hệ thống."
        actions={
          <button
            type="button"
            className="btn-pri"
            onClick={() => { setFormErr(null); setForm({ username: '', password: '', role: 'LIBRARIAN', readerId: '', displayName: '' }); }}
          >
            <UserPlus className="h-4 w-4" />
            Tạo tài khoản
          </button>
        }
      />

      <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <Stat icon={Users} value={status === 'loading' ? '-' : rows.length} label="Tổng tài khoản" />
        <Stat icon={GraduationCap} value={status === 'loading' ? '-' : readerCount} label="Độc giả" />
        <Stat icon={ShieldCheck} value={status === 'loading' ? '-' : staffCount} label="Nhân sự thư viện" />
        <Stat icon={Lock} value={status === 'loading' ? '-' : lockedCount} label="Đang bị khóa" warn={lockedCount > 0} />
      </div>

      <Msg m={msg} onClose={() => setMsg(null)} />

      {form && (
        <Modal
          title="Tạo tài khoản"
          onClose={() => setForm(null)}
          onSubmit={create}
          footer={
            <>
              <button type="button" className="btn" onClick={() => setForm(null)}>Hủy</button>
              <button type="submit" className="btn-pri" disabled={busy}>{busy ? 'Đang tạo...' : 'Tạo tài khoản'}</button>
            </>
          }
        >
          <Msg m={formErr} className="mb-4 mt-0" onClose={() => setFormErr(null)} />
          <div className="grid gap-4 sm:grid-cols-2">
            <div><label htmlFor="a-username">Tên đăng nhập</label><input required className="input font-mono" {...f('username')} /></div>
            <div><label htmlFor="a-password">Mật khẩu (ít nhất 8 ký tự)</label><input required minLength={8} type="password" className="input" {...f('password')} /></div>
            <div><label htmlFor="a-role">Vai trò</label><select className="input" {...f('role')}>{Object.entries(ROLE_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></div>
            {form.role === 'READER' ? (
              <div>
                <label htmlFor="a-readerId">Gắn với độc giả</label>
                <select required className="input" {...f('readerId')}>
                  <option value="">Chọn độc giả</option>
                  {unlinkedReaders.map((r) => (
                    <option key={r.readerId} value={r.readerId}>{r.readerCode} · {r.fullName}</option>
                  ))}
                </select>
                {unlinkedReaders.length === 0 && (
                  <p className="mt-1 text-[12px] text-ink-muted">Tất cả độc giả hiện có đều đã được cấp tài khoản.</p>
                )}
              </div>
            ) : (
              <div><label htmlFor="a-displayName">Tên hiển thị</label><input required className="input" {...f('displayName')} /></div>
            )}
          </div>
        </Modal>
      )}

      {pwFor && (
        <Modal
          title={`Đặt lại mật khẩu cho ${pwFor.username}`}
          onClose={() => setPwFor(null)}
          onSubmit={resetPw}
          footer={
            <>
              <button type="button" className="btn" onClick={() => setPwFor(null)}>Hủy</button>
              <button type="submit" className="btn-pri" disabled={busy}>{busy ? 'Đang lưu...' : 'Lưu mật khẩu'}</button>
            </>
          }
        >
          <Msg m={pwErr} className="mb-4 mt-0" onClose={() => setPwErr(null)} />
          <label htmlFor="newpw">Mật khẩu mới (ít nhất 8 ký tự)</label>
          <input required minLength={8} id="newpw" type="password" className="input" value={pw} onChange={(e) => setPw(e.target.value)} />
        </Modal>
      )}

      {confirmAction && (
        <Modal
          title={confirmAction.type === 'role' ? 'Xác nhận đổi vai trò' : (confirmAction.account.active ? 'Xác nhận khóa tài khoản' : 'Xác nhận mở khóa tài khoản')}
          onClose={() => setConfirmAction(null)}
          footer={
            <>
              <button type="button" className="btn" onClick={() => setConfirmAction(null)}>Hủy</button>
              <button
                type="button"
                className={confirmAction.type === 'lock' && confirmAction.account.active ? 'btn-danger' : 'btn-pri'}
                onClick={runConfirmed}
              >
                {confirmAction.type === 'role' ? 'Đổi vai trò' : (confirmAction.account.active ? 'Khóa tài khoản' : 'Mở khóa')}
              </button>
            </>
          }
        >
          {confirmAction.type === 'role' ? (
            <p className="text-[14px] text-ink">
              Đổi vai trò tài khoản <span className="code">{confirmAction.account.username}</span> từ{' '}
              <b>{ROLE_LABEL[confirmAction.account.role]}</b> sang <b>{ROLE_LABEL[confirmAction.nextRole]}</b>?
            </p>
          ) : (
            <p className="text-[14px] text-ink">
              Bạn có chắc muốn <b>{confirmAction.account.active ? 'khóa' : 'mở khóa'}</b> tài khoản <span className="code">{confirmAction.account.username}</span>?
            </p>
          )}
        </Modal>
      )}

      {status === 'loading' ? (
        <div className="mt-6"><SkeletonTable rows={6} cols={4} /></div>
      ) : (
        <div className="table-wrap scroll-cue mt-6">
          <table className="w-full min-w-[720px]">
            <thead>
              <tr><th>Tài khoản</th><th>Vai trò</th><th>Trạng thái</th><th className="text-right">Thao tác</th></tr>
            </thead>
            <tbody>
              {rows.map((a) => {
                const isSelf = user && a.accountId === user.accountId;
                return (
                  <tr key={a.accountId} className={a.active ? '' : 'bg-canvas/75'}>
                    <td className="whitespace-nowrap">
                      <div className="flex items-center gap-3">
                        <Avatar name={a.displayName || a.username} id={a.username} />
                        <div>
                          <div className="flex items-center gap-2 font-semibold text-ink">
                            <span>{a.displayName}</span>
                            {isSelf && <span className="tag">Bạn</span>}
                          </div>
                          <div className="font-mono text-[11px] text-ink-muted">{a.username}</div>
                        </div>
                      </div>
                    </td>
                    <td>
                      <select
                        aria-label={`Vai trò của ${a.username}`}
                        disabled={isSelf || busy}
                        className="input min-h-[36px] w-auto py-1 text-[13px] font-medium"
                        value={a.role}
                        onChange={(e) => {
                          const nextRole = e.target.value;
                          if (nextRole !== a.role) setConfirmAction({ type: 'role', account: a, nextRole });
                        }}
                      >
                        {Object.entries(ROLE_LABEL)
                          .filter(([k]) => k !== 'READER' || a.readerId != null || a.role === 'READER')
                          .map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                      </select>
                    </td>
                    <td><Status s={a.active ? 'OK' : 'BAD'}>{a.active ? 'Hoạt động' : 'Bị khóa'}</Status></td>
                    <td className="whitespace-nowrap">
                      <div className="flex justify-end gap-2">
                        <button type="button" className="btn btn-sm" onClick={() => { setPwErr(null); setPwFor(a); setPw(''); }}>
                          <KeyRound className="h-3.5 w-3.5" />
                          Đặt lại mật khẩu
                        </button>
                        <button
                          type="button"
                          disabled={isSelf || busy}
                          title={isSelf ? 'Không thể tự khóa tài khoản đang đăng nhập' : undefined}
                          className={a.active ? 'btn-danger btn-sm' : 'btn btn-sm'}
                          onClick={() => setConfirmAction({ type: 'lock', account: a })}
                        >
                          {a.active ? <><Lock className="h-3.5 w-3.5" />Khóa</> : <><Unlock className="h-3.5 w-3.5" />Mở khóa</>}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <Section
        title="Nhật ký kiểm toán"
        icon={ScrollText}
        count={filteredAudit.length}
        action={
          <div className="w-full sm:w-72">
            <SearchInput
              value={auditQ}
              onChange={(v) => { setAuditQ(v); setAuditShown(AUDIT_PAGE); }}
              placeholder="Lọc tài khoản, thao tác, đối tượng"
              ariaLabel="Lọc nhật ký kiểm toán"
            />
          </div>
        }
      >
        {status === 'loading' ? (
          <SkeletonTable rows={4} cols={5} />
        ) : (
          <>
            <div className="table-wrap scroll-cue">
              <table className="w-full min-w-[740px]">
                <thead>
                  <tr><th>Thời điểm</th><th>Tài khoản</th><th>Thao tác</th><th>Đối tượng</th><th>Địa chỉ IP</th></tr>
                </thead>
                <tbody>
                  {filteredAudit.slice(0, auditShown).map((l) => (
                    <tr key={l.auditId}>
                      <td className="whitespace-nowrap font-mono text-[12px] text-ink-secondary tabular">{fmtDateTime(l.occurredAt)}</td>
                      <td className="font-mono text-[12px] font-semibold text-ink">{name(l.accountId)}</td>
                      <td>
                        <span className={`pill border ${
                          l.action.startsWith('LOGIN_FAILED')
                            ? 'border-danger-border bg-danger-bg text-danger'
                            : 'border-ink/15 bg-subtle text-ink-secondary'
                        }`}>
                          {label(l.action)}
                        </span>
                      </td>
                      <td className="text-ink-secondary">{fmtAuditTarget(l.targetType, l.targetId)}</td>
                      <td><span className="code">{l.ipAddress}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {filteredAudit.length > auditShown && (
              <div className="mt-4 text-center">
                <button type="button" className="btn" onClick={() => setAuditShown((n) => n + AUDIT_PAGE)}>
                  Xem thêm ({filteredAudit.length - auditShown} dòng còn lại)
                </button>
              </div>
            )}
          </>
        )}
      </Section>
    </>
  );
}
