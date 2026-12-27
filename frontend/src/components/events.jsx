import { BookmarkCheck, BookUp, BookDown, Repeat, XCircle, Clock3, Settings2, RotateCcw, History } from './icons';
import { Empty } from './ui';
import { fmtDateTime } from '../utils/format';

export const EVENT = {
  RESERVE: 'Đặt mượn',
  CANCEL_RESERVATION: 'Hủy phiếu đặt',
  EXPIRE_RESERVATION: 'Phiếu đặt hết hạn',
  LOAN: 'Mượn',
  RENEW: 'Gia hạn',
  RETURN: 'Trả',
  POLICY_CHANGE: 'Đổi quy định',
};

export const EV_ICON = {
  RESERVE: [BookmarkCheck, 'bg-brass-bg text-brass border border-brass-border'],
  LOAN: [BookUp, 'bg-loan-bg text-loan border border-loan-border'],
  RETURN: [BookDown, 'bg-ok-bg text-ok border border-ok-border'],
  RENEW: [Repeat, 'bg-subtle text-ink border border-ink/20'],
  CANCEL_RESERVATION: [XCircle, 'bg-subtle text-ink-secondary border border-ink/20'],
  EXPIRE_RESERVATION: [Clock3, 'bg-subtle text-ink-secondary border border-ink/20'],
  POLICY_CHANGE: [Settings2, 'bg-subtle text-ink-secondary border border-ink/20'],
};

export const fmtTime = (s) => fmtDateTime(s);

export function EventPill({ type }) {
  const [I, c] = EV_ICON[type] || [RotateCcw, 'bg-subtle text-ink-secondary border border-ink/20'];
  return (
    <span className={`pill ${c}`}>
      <I className="h-3.5 w-3.5" strokeWidth={1.85} />
      {EVENT[type] || type}
    </span>
  );
}

export function HistoryTable({ rows, showReader = true, titleMap = {}, selfUsername = null }) {
  if (!rows.length) {
    return (
      <Empty
        icon={History}
        title="Chưa có giao dịch"
        hint="Các lần đặt mượn, mượn, trả và gia hạn sẽ hiển thị tại đây."
      />
    );
  }
  return (
    <div className="table-wrap scroll-cue">
      <table className="w-full min-w-[680px]">
        <thead>
          <tr>
            <th>Thời điểm</th>
            <th>Loại</th>
            {showReader && <th>Độc giả</th>}
            <th>Tài liệu / Bản sách</th>
            <th>Mã phiếu</th>
            <th>Người thực hiện</th>
            <th>Ghi chú</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((e) => {
            const bookTitle = e.title || (e.barcode ? titleMap[e.barcode] : null);
            const actorLabel = selfUsername && e.performedBy === selfUsername
              ? 'Bạn'
              : (e.performedByName || e.performedBy || '-');
            return (
              <tr key={e.eventId}>
                <td className="whitespace-nowrap font-mono text-[12px] text-ink-secondary tabular">{fmtTime(e.occurredAt)}</td>
                <td><EventPill type={e.eventType} /></td>
                {showReader && <td className="font-mono text-[12px] font-semibold text-ink">{e.readerCode || '-'}</td>}
                <td>
                  {e.barcode ? (
                    <div className="min-w-0">
                      {bookTitle && <div className="font-medium text-ink leading-snug">{bookTitle}</div>}
                      <span className="code">{e.barcode}</span>
                    </div>
                  ) : (
                    <span className="text-ink-muted">-</span>
                  )}
                </td>
                <td>{e.refId ? <span className="code">{e.refId}</span> : <span className="text-ink-muted">-</span>}</td>
                <td className="text-ink-secondary whitespace-nowrap">{actorLabel}</td>
                <td className="text-ink-secondary">{e.detail || '-'}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
