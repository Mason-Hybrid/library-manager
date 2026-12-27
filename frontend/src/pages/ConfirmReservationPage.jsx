import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { MapPin, Clock3, ArrowLeft, BookMarked, MousePointerClick, Footprints, BookOpenCheck, User, BookCopy, Eye, SearchX } from '../components/icons';
import { api } from '../api/client';
import { useAuth } from '../components/AuthContext';
import Head from '../components/Head';
import Msg, { fromError, fromResult } from '../components/Msg';
import { BookCover, Empty, LibEmblem, SkeletonCards } from '../components/ui';
import { formatLocations } from '../utils/format';

export default function ConfirmReservationPage() {
  const { titleId } = useParams();
  const { user } = useAuth();
  const [info, setInfo] = useState(null);
  const [status, setStatus] = useState('loading');
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    setStatus('loading');
    setMsg(null);
    Promise.all([
      api(`/api/reservations/preview/${encodeURIComponent(titleId)}`),
      api(`/api/titles?q=${encodeURIComponent(titleId)}`).catch(() => []),
    ])
      .then(([preview, titles]) => {
        if (!active) return;
        const match = Array.isArray(titles) ? titles.find((r) => r.title?.titleId === preview.titleId) : null;
        setInfo({
          ...preview,
          isbn: preview.isbn || match?.title?.isbn || '',
          publisher: preview.publisher || match?.title?.publisher || '',
          publishYear: preview.publishYear || match?.title?.publishYear || null,
          locations: preview.locations || match?.locations || [],
          availableCount: preview.availableCount ?? match?.availableCount ?? 1,
          borrowableCount: preview.borrowableCount ?? match?.borrowableCount ?? 1,
          readOnlyOnly: preview.readOnlyOnly ?? match?.readOnlyOnly ?? false,
        });
        setStatus('ready');
      })
      .catch((e) => {
        if (!active) return;
        setMsg(fromError(e));
        setStatus('error');
      });
    return () => { active = false; };
  }, [titleId]);

  const confirm = async () => {
    if (busy || !info || info.readOnlyOnly || info.availableCount <= 0) return;
    setBusy(true);
    try {
      const res = await api('/api/reservations', { method: 'POST', body: { titleId } });
      setMsg(fromResult(res));
      setInfo((prev) => (prev ? { ...prev, availableCount: Math.max(0, prev.availableCount - 1) } : prev));
    } catch (e) {
      setMsg(fromError(e));
    } finally {
      setBusy(false);
    }
  };

  const done = msg?.ok;
  const blocked = info && (info.readOnlyOnly || info.availableCount <= 0);
  const steps = info ? [
    [MousePointerClick, 'Xác nhận đặt mượn', 'Hệ thống tạm giữ cho bạn 1 bản sách khả dụng.'],
    [Footprints, `Đến ${info.pickupCounter}`, `Trong vòng ${info.holdHours} giờ kể từ lúc xác nhận.`],
    [BookOpenCheck, 'Nhận sách tại quầy', 'Mang thẻ thư viện để nhân viên lập phiếu mượn.'],
  ] : [];

  const recoveryAction = (msg?.code === 'MSG 04' || msg?.code === 'MSG 05') ? (
    <Link to="/sach-cua-toi" className="btn btn-sm">Xem Sách của tôi</Link>
  ) : msg?.code === 'MSG 03' ? (
    <p className="text-[12.5px] text-ink-secondary">
      Liên hệ Quầy mượn trả tầng 2 (Thứ 2 - Thứ 7, 07:30 - 20:30) để kiểm tra hoặc gia hạn thẻ.
    </p>
  ) : null;

  return (
    <>
      <Head
        title="Xác nhận đặt mượn"
        lead="Kiểm tra thông tin tài liệu, số bản sẵn sàng và quầy nhận trước khi gửi yêu cầu giữ sách."
        breadcrumb={[{ to: '/', label: 'Tra cứu' }, { label: 'Xác nhận đặt mượn' }]}
      />

      {status === 'loading' && <SkeletonCards count={2} />}

      {status === 'error' && (
        <Empty
          icon={SearchX}
          title="Không thể tải thông tin tài liệu"
          hint={msg?.message || 'Đầu sách không tồn tại hoặc tạm ngừng lưu hành.'}
          action={<Link to="/" className="btn-pri">Về trang tra cứu</Link>}
        />
      )}

      {done && (
        <div className="fade-in mb-6 max-w-6xl rounded-[4px] border border-ok-border bg-ok-bg p-6">
          <div className="flex items-start gap-4">
            <LibEmblem name="seal-check" className="mt-0.5 h-7 w-7 flex-none text-ok" />
            <div>
              <h2 className="font-display text-[24px] font-semibold text-ok">Đặt mượn thành công</h2>
              <p className="mt-1 text-[14px] text-ink">{msg.message}</p>
              <div className="mt-4 flex flex-wrap gap-2">
                <Link className="btn-pri" to="/sach-cua-toi"><BookMarked className="h-4 w-4" />Xem Sách của tôi</Link>
                <Link className="btn" to="/">Tra cứu tiếp</Link>
              </div>
            </div>
          </div>
        </div>
      )}

      {status === 'ready' && info && (
        <div className="grid max-w-6xl items-start gap-6 lg:grid-cols-[1.55fr_1fr]">
          <div className="card flex flex-col gap-6 p-6 sm:flex-row sm:items-start">
            <BookCover id={info.titleId} isbn={info.isbn} title={info.title} authors={info.authors} publishYear={info.publishYear} docType={info.docType} size="lg" />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="tag">{info.docType}</span>
                <span className="code">{info.titleId}</span>
                {info.isbn && <span className="font-mono text-[11.5px] text-ink-muted whitespace-nowrap">ISBN {info.isbn}</span>}
              </div>
              <h2 className="mt-3 font-display text-[25px] font-semibold leading-snug text-ink">{info.title}</h2>
              <div className="mt-1 text-[14px] text-ink-secondary">{info.authors}</div>

              <dl className="mt-5 divide-y divide-rule border-y border-rule text-[13.5px]">
                <div className="flex items-start justify-between gap-3 py-2.5">
                  <dt className="flex flex-none items-center gap-2 text-ink-muted">
                    <BookCopy className="h-4 w-4 flex-none text-ink-muted" />
                    Tình trạng
                  </dt>
                  <dd className={`text-right font-semibold tabular ${info.readOnlyOnly ? 'text-readonly' : info.availableCount > 0 ? 'text-ok' : 'text-danger'}`}>
                    {info.readOnlyOnly ? 'Chỉ đọc tại chỗ' : `${info.availableCount} / ${info.borrowableCount} bản sẵn sàng`}
                  </dd>
                </div>
                {info.locations?.length > 0 && (
                  <div className="flex items-start justify-between gap-3 py-2.5">
                    <dt className="flex flex-none items-center gap-2 text-ink-muted">
                      <MapPin className="h-4 w-4 flex-none text-ink-muted" />
                      Vị trí giá
                    </dt>
                    <dd className="text-right font-medium text-ink">{formatLocations(info.locations)}</dd>
                  </div>
                )}
                <div className="flex items-start justify-between gap-3 py-2.5">
                  <dt className="flex flex-none items-center gap-2 text-ink-muted">
                    <MapPin className="h-4 w-4 flex-none text-ink-muted" />
                    Nơi nhận sách
                  </dt>
                  <dd className="text-right font-medium text-ink">{info.pickupCounter}</dd>
                </div>
                <div className="flex items-start justify-between gap-3 py-2.5">
                  <dt className="flex flex-none items-center gap-2 text-ink-muted">
                    <Clock3 className="h-4 w-4 flex-none text-ink-muted" />
                    Giữ chỗ
                  </dt>
                  <dd className="text-right font-medium text-ink">{info.holdHours} giờ kể từ lúc xác nhận</dd>
                </div>
                {user && (
                  <div className="flex items-start justify-between gap-3 py-2.5">
                    <dt className="flex flex-none items-center gap-2 text-ink-muted">
                      <User className="h-4 w-4 flex-none text-ink-muted" />
                      Người đặt
                    </dt>
                    <dd className="text-right font-medium text-ink">{user.displayName}</dd>
                  </div>
                )}
              </dl>

              {!done && blocked && (
                <div role="alert" className="mt-4 flex items-start gap-2.5 rounded-[3px] border border-readonly-border bg-readonly-bg px-3.5 py-3 text-[13px] text-readonly">
                  <Eye className="mt-0.5 h-4 w-4 flex-none" />
                  <span>
                    {info.readOnlyOnly
                      ? 'Tài liệu này chỉ phục vụ đọc trực tiếp tại phòng đọc, không hỗ trợ đặt mượn về.'
                      : 'Hiện đã hết bản sách sẵn sàng để đặt mượn. Vui lòng quay lại sau hoặc chọn tài liệu khác.'}
                  </span>
                </div>
              )}

              {!done && <Msg m={msg} className="mt-4" action={recoveryAction} />}

              {!done && (
                <div className="mt-5 flex flex-wrap gap-2">
                  <button
                    type="button"
                    className="btn-pri h-10 whitespace-nowrap px-5"
                    disabled={busy || blocked}
                    onClick={confirm}
                  >
                    {busy ? 'Đang xử lý...' : info.readOnlyOnly ? 'Chỉ đọc tại chỗ' : info.availableCount <= 0 ? 'Tạm hết bản' : 'Xác nhận đặt mượn'}
                  </button>
                  <Link className="btn h-10 whitespace-nowrap" to="/">
                    <ArrowLeft className="h-4 w-4" />
                    {blocked ? 'Chọn tài liệu khác' : 'Quay lại'}
                  </Link>
                </div>
              )}
            </div>
          </div>

          <div className="card p-6 lg:sticky lg:top-20">
            <h2 className="section-title mb-4">{blocked && !done ? 'Lưu ý tại thư viện' : 'Quy trình nhận sách'}</h2>
            {blocked && !done ? (
              <p className="text-[13.5px] leading-relaxed text-ink-secondary">
                {info.readOnlyOnly
                  ? `Bạn có thể đến ${formatLocations(info.locations) || info.pickupCounter} và xuất trình thẻ thư viện để đọc tài liệu trực tiếp tại chỗ.`
                  : 'Khi độc giả khác trả sách về quầy, trạng thái sẵn sàng sẽ tự động cập nhật trên danh mục tra cứu.'}
              </p>
            ) : (
              <ol className="space-y-4">
                {steps.map(([I, t, d], i) => (
                  <li key={t} className="flex gap-3.5 border-b border-rule pb-4 last:border-b-0 last:pb-0">
                    <div className={`flex h-8 w-8 flex-none items-center justify-center rounded-[2px] font-mono text-[12px] font-semibold ${
                      done && i === 0 ? 'bg-ok text-white' : 'border border-ink/20 bg-subtle text-ink-secondary'
                    }`}>
                      <I className="h-4 w-4" strokeWidth={1.75} />
                    </div>
                    <div>
                      <div className="text-[14px] font-semibold text-ink">{t}</div>
                      <div className="mt-0.5 text-[13px] text-ink-secondary">{d}</div>
                    </div>
                  </li>
                ))}
              </ol>
            )}
            <div className="mt-5 border-t border-rule pt-4 text-[12.5px] text-ink-secondary">
              <div className="font-semibold text-ink">Hỗ trợ tại quầy</div>
              <p className="mt-1">Quầy mượn trả tầng 2 và tầng 3. Phục vụ từ Thứ 2 đến Thứ 7, 07:30 - 20:30.</p>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
