import { useEffect, useState } from 'react';
import { GraduationCap, Presentation, Save, Layers, BookOpen, BookMarked } from '../components/icons';
import { api } from '../api/client';
import Head from '../components/Head';
import Msg, { fromError } from '../components/Msg';
import { Modal, SkeletonCards, Switch, Tabs } from '../components/ui';
import { fmtDate, todayIso } from '../utils/format';

const GROUP = { STUDENT: 'Sinh viên', LECTURER: 'Giảng viên' };
const DOC = { TEXTBOOK: 'Giáo trình', REFERENCE: 'Tham khảo' };
const FIELDS = [
  ['maxItems', 'Tối đa', 'cuốn', 1],
  ['loanDays', 'Thời hạn mượn', 'ngày', 1],
  ['maxRenewals', 'Số lần gia hạn', 'lần', 0],
  ['renewDays', 'Mỗi lần gia hạn', 'ngày', 1],
  ['holdHours', 'Giữ sách khi đặt', 'giờ', 1],
];

const formFromPolicy = (p) => ({
  maxItems: String(p?.maxItems ?? 5),
  loanDays: String(p?.loanDays ?? 30),
  maxRenewals: String(p?.maxRenewals ?? 1),
  renewDays: String(p?.renewDays ?? 7),
  holdHours: String(p?.holdHours ?? 24),
  effectiveFrom: todayIso(),
});

export default function PolicyPage() {
  const [data, setData] = useState(null);
  const [form, setForm] = useState({});
  const [initial, setInitial] = useState({});
  const [tab, setTab] = useState('STUDENT');
  const [busyKey, setBusyKey] = useState(null);
  const [askToggle, setAskToggle] = useState(null);
  const [msg, setMsg] = useState(null);

  const load = () => api('/api/policies').then((d) => {
    setData(d);
    const f = {};
    d.current.forEach((c) => {
      f[c.readerGroup + c.docType] = formFromPolicy(c.latest);
    });
    setForm(f);
    setInitial(f);
  }).catch((e) => setMsg(fromError(e)));
  useEffect(() => { load(); }, []);

  const set = (k, field, v) => setForm((prev) => ({ ...prev, [k]: { ...prev[k], [field]: v } }));

  const isDirty = (k) => JSON.stringify(form[k]) !== JSON.stringify(initial[k]);

  const save = async (e, c) => {
    e.preventDefault();
    const k = c.readerGroup + c.docType;
    if (busyKey || !isDirty(k)) return;
    const f = form[k];
    setBusyKey(k);
    try {
      const p = await api('/api/policies', {
        method: 'POST',
        body: {
          readerGroup: c.readerGroup,
          docType: c.docType,
          maxItems: +f.maxItems,
          loanDays: +f.loanDays,
          maxRenewals: +f.maxRenewals,
          renewDays: +f.renewDays,
          holdHours: +f.holdHours,
          effectiveFrom: f.effectiveFrom,
        },
      });
      setMsg({ ok: true, message: `Đã lưu quy định ${GROUP[p.readerGroup]} - ${DOC[p.docType]}, phiên bản ${p.version}.` });
      load();
    } catch (ex) {
      setMsg(fromError(ex));
    } finally {
      setBusyKey(null);
    }
  };

  const confirmToggle = async () => {
    const on = askToggle;
    setAskToggle(null);
    if (busyKey) return;
    setBusyKey('toggle');
    try {
      await api('/api/policies/block-overdue', { method: 'PUT', body: { enabled: on } });
      setMsg({ ok: true, message: `Đã ${on ? 'bật' : 'tắt'} chặn khi còn sách quá hạn.` });
      load();
    } catch (ex) {
      setMsg(fromError(ex));
    } finally {
      setBusyKey(null);
    }
  };

  const groupCards = data ? data.current.filter((c) => c.readerGroup === tab) : [];

  return (
    <>
      <Head
        title="Quy định mượn trả"
        lead="Thiết lập hạn mức mượn, thời hạn, số lượt gia hạn và thời gian giữ chỗ theo nhóm độc giả."
      />
      <Msg m={msg} onClose={() => setMsg(null)} />

      {!data ? (
        <SkeletonCards count={2} />
      ) : (
        <>
          <div className="card mb-6 p-5">
            <Switch
              checked={data.blockOverdue}
              disabled={busyKey === 'toggle'}
              onChange={(on) => setAskToggle(on)}
              label="Chặn mượn khi còn sách quá hạn"
              hint="Khi bật, độc giả đang giữ sách quá hạn không thể đặt mượn trực tuyến hoặc lập phiếu tại quầy."
            />
          </div>

          <Tabs
            ariaLabel="Nhóm quy định"
            value={tab}
            onChange={setTab}
            tabs={[
              { value: 'STUDENT', label: 'Sinh viên', icon: GraduationCap },
              { value: 'LECTURER', label: 'Giảng viên', icon: Presentation },
              { value: 'VERSIONS', label: 'Lịch sử phiên bản', icon: Layers, count: data.versions.length },
            ]}
          />

          {tab === 'VERSIONS' ? (
            <div className="table-wrap scroll-cue">
              <table className="w-full min-w-[740px]">
                <thead>
                  <tr>
                    <th>Nhóm - loại</th>
                    <th>Phiên bản</th>
                    <th className="text-right">Tối đa</th>
                    <th className="text-right">Ngày mượn</th>
                    <th className="text-right">Gia hạn</th>
                    <th className="text-right">Ngày gia hạn</th>
                    <th className="text-right">Giữ sách</th>
                    <th>Áp dụng từ</th>
                  </tr>
                </thead>
                <tbody>
                  {data.versions.map((p) => (
                    <tr key={p.policyId}>
                      <td className="font-medium text-ink">{GROUP[p.readerGroup]} - {DOC[p.docType]}</td>
                      <td><span className="code">v{p.version}</span></td>
                      <td className="text-right tabular">{p.maxItems} cuốn</td>
                      <td className="text-right tabular">{p.loanDays} ngày</td>
                      <td className="text-right tabular">{p.maxRenewals} lần</td>
                      <td className="text-right tabular">{p.renewDays} ngày</td>
                      <td className="text-right tabular">{p.holdHours} giờ</td>
                      <td className="text-ink-secondary tabular whitespace-nowrap">{fmtDate(p.effectiveFrom)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="grid gap-5 lg:grid-cols-2">
              {groupCards.map((c) => {
                const k = c.readerGroup + c.docType;
                const Icon = c.docType === 'TEXTBOOK' ? BookOpen : BookMarked;
                const dirty = isDirty(k);
                const pending = c.latest && c.applied ? c.latest.version !== c.applied.version : false;
                return (
                  <form key={k} className="card p-6" onSubmit={(e) => save(e, c)}>
                    <div className="mb-5 flex flex-wrap items-start justify-between gap-3 border-b border-rule pb-4">
                      <div className="flex items-center gap-3">
                        <div className={`flex h-10 w-10 items-center justify-center rounded-[3px] border ${
                          c.docType === 'TEXTBOOK'
                            ? 'border-loan-border bg-loan-bg text-loan'
                            : 'border-brass-border bg-brass-bg text-brass'
                        }`}>
                          <Icon className="h-5 w-5" strokeWidth={1.75} />
                        </div>
                        <div>
                          <h2 className="font-display text-[22px] font-semibold text-ink">{DOC[c.docType]}</h2>
                          <div className="muted">{GROUP[c.readerGroup]}</div>
                        </div>
                      </div>
                      <div className="text-right">
                        <span className="tag">{c.applied ? `Phiên bản ${c.applied.version}` : 'Chưa áp dụng'}</span>
                        {pending && (
                          <div className="mt-1 text-[11px] font-medium text-brass">
                            v{c.latest.version} chờ ngày áp dụng
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3.5">
                      {FIELDS.map(([f, l, unit, min]) => (
                        <div key={f}>
                          <label htmlFor={k + f}>{l}</label>
                          <div className="relative">
                            <input
                              id={k + f}
                              required
                              type="number"
                              min={min}
                              className="input pr-12 font-mono tabular"
                              value={form[k]?.[f] ?? ''}
                              onChange={(e) => set(k, f, e.target.value)}
                            />
                            <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[12px] text-ink-muted">{unit}</span>
                          </div>
                        </div>
                      ))}
                      <div>
                        <label htmlFor={k + 'ef'}>Áp dụng từ</label>
                        <input
                          id={k + 'ef'}
                          required
                          type="date"
                          className="input font-mono text-[13px]"
                          value={form[k]?.effectiveFrom || ''}
                          onChange={(e) => set(k, 'effectiveFrom', e.target.value)}
                        />
                      </div>
                    </div>

                    <button
                      type="submit"
                      className={`${dirty ? 'btn-pri' : 'btn'} mt-5 w-full`}
                      disabled={!dirty || busyKey === k}
                    >
                      <Save className="h-4 w-4" />
                      {busyKey === k ? 'Đang lưu...' : dirty ? 'Lưu thành phiên bản mới' : 'Chưa có thay đổi'}
                    </button>
                  </form>
                );
              })}
            </div>
          )}
        </>
      )}

      {askToggle !== null && (
        <Modal
          title="Xác nhận thay đổi chính sách quá hạn"
          onClose={() => setAskToggle(null)}
          footer={
            <>
              <button type="button" className="btn" onClick={() => setAskToggle(null)}>Hủy</button>
              <button type="button" className="btn-pri" onClick={confirmToggle}>
                {askToggle ? 'Bật chặn quá hạn' : 'Tắt chặn quá hạn'}
              </button>
            </>
          }
        >
          <p className="text-[14px] text-ink">
            Bạn sắp <b>{askToggle ? 'bật' : 'tắt'}</b> quy định chặn độc giả mượn hoặc đặt sách mới khi còn sách quá hạn. Thay đổi có hiệu lực ngay trên toàn hệ thống.
          </p>
        </Modal>
      )}
    </>
  );
}
