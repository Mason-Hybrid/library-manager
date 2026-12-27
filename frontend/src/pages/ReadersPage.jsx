import { useEffect, useState } from 'react';
import { UserPlus, Pencil, Users, GraduationCap, Presentation, Lock } from '../components/icons';
import { api } from '../api/client';
import Head from '../components/Head';
import Msg, { fromError } from '../components/Msg';
import Status from '../components/Status';
import { Avatar, Empty, Modal, SearchInput, SkeletonTable, Stat } from '../components/ui';
import { fmtDate, todayIso } from '../utils/format';

const GROUP = { STUDENT: 'Sinh viên', LECTURER: 'Giảng viên' };
const CARD = { ACTIVE: 'Hoạt động', LOCKED: 'Bị khóa', EXPIRED: 'Hết hạn' };
const nextYear = () => { const d = new Date(); d.setFullYear(d.getFullYear() + 1); return d.toISOString().slice(0, 10); };
const EMPTY = { readerCode: '', fullName: '', email: '', readerGroup: 'STUDENT', cardStatus: 'ACTIVE', cardExpiry: nextYear() };

export default function ReadersPage() {
  const [q, setQ] = useState('');
  const [rows, setRows] = useState([]);
  const [allRows, setAllRows] = useState([]);
  const [status, setStatus] = useState('loading');
  const [edit, setEdit] = useState(null);
  const [modalErr, setModalErr] = useState(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);

  const loadAll = () => {
    api('/api/readers').then(setAllRows).catch(() => {});
  };
  const load = () => {
    setStatus((s) => (s === 'ready' ? s : 'loading'));
    api(`/api/readers?q=${encodeURIComponent(q)}`)
      .then((d) => {
        setRows(d);
        if (!q.trim()) setAllRows(d);
        setStatus('ready');
      })
      .catch((e) => { setMsg(fromError(e)); setStatus('error'); });
  };
  useEffect(() => { loadAll(); }, []);
  useEffect(() => {
    const t = setTimeout(load, 200);
    return () => clearTimeout(t);
  }, [q]);

  const save = async (e) => {
    e.preventDefault();
    if (busy) return;
    if (!edit.data.readerCode.trim() || !edit.data.fullName.trim()) {
      setModalErr({ ok: false, message: 'Vui lòng nhập đầy đủ mã độc giả và họ tên.' });
      return;
    }
    setBusy(true);
    setModalErr(null);
    try {
      const d = edit.data;
      const r = edit.isNew
        ? await api('/api/readers', { method: 'POST', body: d })
        : await api(`/api/readers/${d.readerId}`, { method: 'PUT', body: d });
      setMsg({ ok: true, message: `Đã lưu độc giả ${r.readerCode}.` });
      setEdit(null);
      load();
      loadAll();
    } catch (ex) {
      setModalErr(fromError(ex));
    } finally {
      setBusy(false);
    }
  };

  const f = (k) => ({ id: `r-${k}`, value: edit.data[k] ?? '', onChange: (e) => setEdit({ ...edit, data: { ...edit.data, [k]: e.target.value } }) });
  const statBase = allRows.length ? allRows : rows;
  const count = (fn) => statBase.filter(fn).length;
  const today = todayIso();
  const isCardValid = (r) => r.cardStatus === 'ACTIVE' && String(r.cardExpiry) >= today;
  const displayCard = (r) => (r.cardStatus === 'ACTIVE' && String(r.cardExpiry) < today ? 'EXPIRED' : r.cardStatus);

  return (
    <>
      <Head
        title="Độc giả"
        lead="Quản lý hồ sơ bạn đọc, nhóm độc giả và hiệu lực thẻ thư viện."
        actions={
          <button type="button" className="btn-pri" onClick={() => { setModalErr(null); setEdit({ isNew: true, data: { ...EMPTY } }); }}>
            <UserPlus className="h-4 w-4" />
            Thêm độc giả
          </button>
        }
      />

      <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <Stat icon={Users} value={status === 'loading' ? '-' : statBase.length} label="Tổng độc giả" />
        <Stat icon={GraduationCap} value={status === 'loading' ? '-' : count((r) => r.readerGroup === 'STUDENT')} label="Sinh viên" />
        <Stat icon={Presentation} value={status === 'loading' ? '-' : count((r) => r.readerGroup === 'LECTURER')} label="Giảng viên" />
        <Stat icon={Lock} value={status === 'loading' ? '-' : count((r) => !isCardValid(r))} label="Thẻ khóa / hết hạn" />
      </div>

      <div className="mt-6 max-w-xl">
        <SearchInput
          id="rq"
          value={q}
          onChange={setQ}
          placeholder="Tìm theo mã hoặc họ tên"
          ariaLabel="Tìm độc giả"
        />
      </div>

      <Msg m={msg} onClose={() => setMsg(null)} />

      {edit && (
        <Modal
          title={edit.isNew ? 'Thêm độc giả' : `Sửa độc giả ${edit.data.readerCode}`}
          onClose={() => setEdit(null)}
          onSubmit={save}
          footer={
            <>
              <button type="button" className="btn" onClick={() => setEdit(null)}>Hủy</button>
              <button type="submit" className="btn-pri" disabled={busy}>{busy ? 'Đang lưu...' : 'Lưu độc giả'}</button>
            </>
          }
        >
          <Msg m={modalErr} className="mb-4 mt-0" onClose={() => setModalErr(null)} />
          <div className="grid gap-4 sm:grid-cols-2">
            <div><label htmlFor="r-readerCode">Mã độc giả</label><input required className="input font-mono" disabled={!edit.isNew} {...f('readerCode')} /></div>
            <div><label htmlFor="r-readerGroup">Nhóm độc giả</label><select className="input" {...f('readerGroup')}>{Object.entries(GROUP).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></div>
            <div className="sm:col-span-2"><label htmlFor="r-fullName">Họ tên</label><input required className="input" {...f('fullName')} /></div>
            <div className="sm:col-span-2"><label htmlFor="r-email">Email</label><input required type="email" className="input" {...f('email')} /></div>
            <div>
              <label htmlFor="r-cardStatus">Trạng thái thẻ</label>
              <select
                className="input"
                id="r-cardStatus"
                value={edit.data.cardStatus === 'LOCKED' ? 'LOCKED' : 'ACTIVE'}
                onChange={(e) => setEdit({ ...edit, data: { ...edit.data, cardStatus: e.target.value } })}
              >
                <option value="ACTIVE">Hoạt động</option>
                <option value="LOCKED">Bị khóa</option>
              </select>
            </div>
            <div><label htmlFor="r-cardExpiry">Thẻ hết hạn ngày</label><input required type="date" className="input font-mono" {...f('cardExpiry')} /></div>
          </div>
          <p className="mt-3 text-[12px] text-ink-muted">Trạng thái "Hết hạn" được tự động suy ra từ ngày hết hạn thẻ.</p>
        </Modal>
      )}

      {status === 'loading' ? (
        <div className="mt-4"><SkeletonTable rows={5} cols={5} /></div>
      ) : rows.length ? (
        <div className="table-wrap scroll-cue mt-4">
          <table className="w-full min-w-[620px] [&_th]:px-3 [&_td]:px-3">
            <thead>
              <tr><th>Độc giả</th><th>Nhóm</th><th>Thẻ</th><th>Hết hạn</th><th className="text-right">Thao tác</th></tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.readerId}>
                  <td>
                    <div className="flex items-center gap-3 min-w-0">
                      <Avatar name={r.fullName} id={r.readerCode} />
                      <div className="min-w-0">
                        <div className="font-semibold text-ink truncate">{r.fullName}</div>
                        <div className="truncate text-[12px] text-ink-muted">
                          <span className="font-mono text-ink-secondary">{r.readerCode}</span> · {r.email}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="whitespace-nowrap">
                    <span className={`pill border ${
                      r.readerGroup === 'STUDENT'
                        ? 'border-loan-border bg-loan-bg text-loan'
                        : 'border-brass-border bg-brass-bg text-brass'
                    }`}>
                      {GROUP[r.readerGroup]}
                    </span>
                  </td>
                  <td className="whitespace-nowrap"><Status s={isCardValid(r) ? 'OK' : 'BAD'}>{CARD[displayCard(r)]}</Status></td>
                  <td className="text-ink-secondary tabular whitespace-nowrap">{fmtDate(r.cardExpiry)}</td>
                  <td className="text-right whitespace-nowrap">
                    <button type="button" className="btn btn-sm" onClick={() => { setModalErr(null); setEdit({ isNew: false, data: { ...r } }); }}>
                      <Pencil className="h-3.5 w-3.5" />
                      Sửa
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <Empty
          className="mt-4"
          icon={Users}
          title="Không tìm thấy độc giả"
          action={q && <button type="button" className="btn" onClick={() => setQ('')}>Xóa từ khóa</button>}
        />
      )}
    </>
  );
}
