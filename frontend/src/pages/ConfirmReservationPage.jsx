import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { MapPin, Clock3, CheckCircle2, ArrowLeft, BookMarked, MousePointerClick, Footprints, BookOpenCheck, User } from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../components/AuthContext';
import Head from '../components/Head';
import Msg, { fromError, fromResult } from '../components/Msg';
import { BookCover } from '../components/ui';

// UC-07: Xác nhận đặt mượn (BR 01 – BR 07)
export default function ConfirmReservationPage() {
  const { titleId } = useParams();
  const { user } = useAuth();
  const [info, setInfo] = useState(null);
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api(`/api/reservations/preview/${titleId}`).then(setInfo).catch((e) => setMsg(fromError(e)));
  }, [titleId]);

  const confirm = async () => {
    setBusy(true);
    try { setMsg(fromResult(await api('/api/reservations', { method: 'POST', body: { titleId } }))); }
    catch (e) { setMsg(fromError(e)); }
    finally { setBusy(false); }
  };
  const done = msg?.ok;

  const steps = info ? [
    [MousePointerClick, 'Xác nhận đặt mượn', 'Hệ thống giữ cho bạn 1 bản sách.'],
    [Footprints, `Đến ${info.pickupCounter}`, `Trong vòng ${info.holdHours} giờ kể từ lúc xác nhận.`],
    [BookOpenCheck, 'Nhận sách', 'Mang thẻ thư viện, nhân viên lập phiếu mượn cho bạn.'],
  ] : [];

  return (
    <>
      <Head title="Xác nhận đặt mượn" lead="Xem lại thông tin rồi bấm xác nhận. Số bản còn lại được kiểm tra lại đúng lúc bạn xác nhận." />
      {done && (
        <div className="fade-in mb-6 max-w-4xl rounded-3xl border border-emerald-200 bg-gradient-to-br from-emerald-50 to-white p-6 shadow-sm">
          <div className="flex items-start gap-4">
            <div className="flex h-12 w-12 flex-none items-center justify-center rounded-full bg-brand text-white shadow-lg shadow-brand/30"><CheckCircle2 className="h-7 w-7" /></div>
            <div>
              <h3 className="text-2xl">Đặt mượn thành công</h3>
              <p className="mt-1 text-gray-700">{msg.message}</p>
              <div className="mt-4 flex flex-wrap gap-2"><Link className="btn-pri" to="/sach-cua-toi"><BookMarked className="h-4 w-4" />Xem Sách của tôi</Link><Link className="btn" to="/">Tra cứu tiếp</Link></div>
            </div>
          </div>
        </div>
      )}
      {info && (
        <div className="grid max-w-5xl items-start gap-6 lg:grid-cols-[1.3fr_1fr]">
          <div className="card flex flex-col gap-5 p-6 sm:flex-row">
            <BookCover id={info.titleId} title={info.title} docType={info.docType} size="lg" />
            <div className="min-w-0 flex-1">
              <span className="tag">{info.docType}</span>
              <h3 className="mt-2 text-2xl leading-snug">{info.title}</h3>
              <div className="mt-1 text-gray-600">{info.authors}</div>
              <dl className="mt-5 space-y-3">
                <div className="flex gap-3"><MapPin className="mt-0.5 h-5 w-5 flex-none text-brand" /><div><dt className="muted">Nơi nhận sách</dt><dd className="font-semibold">{info.pickupCounter}</dd></div></div>
                <div className="flex gap-3"><Clock3 className="mt-0.5 h-5 w-5 flex-none text-brand" /><div><dt className="muted">Thời gian giữ sách</dt><dd className="font-semibold">{info.holdHours} giờ kể từ lúc xác nhận</dd></div></div>
                {user && <div className="flex gap-3"><User className="mt-0.5 h-5 w-5 flex-none text-brand" /><div><dt className="muted">Người đặt</dt><dd className="font-semibold">{user.displayName}</dd></div></div>}
              </dl>
              {!done && (
                <div className="mt-6 flex flex-wrap gap-2">
                  <button className="btn-pri h-12 px-6 text-base" disabled={busy} onClick={confirm}>{busy ? 'Đang xử lý…' : 'Xác nhận đặt mượn'}</button>
                  <Link className="btn h-12" to="/"><ArrowLeft className="h-4 w-4" />Quay lại</Link>
                </div>
              )}
            </div>
          </div>
          <div className="card p-6">
            <div className="section-title">Sau khi đặt</div>
            <ol className="relative space-y-5">
              {steps.map(([I, t, d], i) => (
                <li key={t} className="relative flex gap-3">
                  {i < steps.length - 1 && <span className="absolute left-[19px] top-10 h-[calc(100%-12px)] w-px bg-gray-200" />}
                  <div className={`flex h-10 w-10 flex-none items-center justify-center rounded-full ${done && i === 0 ? 'bg-brand text-white' : 'bg-brand-mist text-brand-dark'}`}><I className="h-5 w-5" /></div>
                  <div><div className="font-semibold">{t}</div><div className="muted">{d}</div></div>
                </li>
              ))}
            </ol>
          </div>
        </div>
      )}
      {!done && <div className="max-w-5xl"><Msg m={msg} /></div>}
    </>
  );
}
