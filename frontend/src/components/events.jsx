import { BookmarkCheck, BookUp, BookDown, Repeat, XCircle, Clock3, Settings2, RotateCcw } from 'lucide-react';
import { Empty } from './ui';
import { History } from 'lucide-react';

export const EVENT = { RESERVE: 'Đặt mượn', CANCEL_RESERVATION: 'Hủy phiếu đặt', EXPIRE_RESERVATION: 'Phiếu đặt hết hạn', LOAN: 'Mượn', RENEW: 'Gia hạn', RETURN: 'Trả', POLICY_CHANGE: 'Đổi quy định' };
export const EV_ICON = {
  RESERVE: [BookmarkCheck, 'bg-amber-100 text-amber-700'], LOAN: [BookUp, 'bg-sky-100 text-sky-700'], RETURN: [BookDown, 'bg-emerald-100 text-emerald-700'],
  RENEW: [Repeat, 'bg-violet-100 text-violet-700'], CANCEL_RESERVATION: [XCircle, 'bg-gray-100 text-gray-600'], EXPIRE_RESERVATION: [Clock3, 'bg-gray-100 text-gray-600'],
  POLICY_CHANGE: [Settings2, 'bg-gray-100 text-gray-600'],
};
export const fmtTime = (s) => new Date(s).toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit', year: 'numeric' });

export function EventPill({ type }) {
  const [I, c] = EV_ICON[type] || [RotateCcw, 'bg-gray-100 text-gray-600'];
  return <span className={`pill ${c}`}><I className="h-3.5 w-3.5" />{EVENT[type] || type}</span>;
}

export function HistoryTable({ rows, showReader = true }) {
  if (!rows.length) return <Empty icon={History} title="Chưa có giao dịch" hint="Các lần đặt mượn, mượn, trả và gia hạn sẽ hiện ở đây." />;
  return (
    <div className="table-wrap"><table className="w-full text-[15px]">
      <thead><tr><th>Thời điểm</th><th>Loại</th>{showReader && <th>Độc giả</th>}<th>Bản sách</th><th>Mã phiếu</th><th>Người thực hiện</th><th>Ghi chú</th></tr></thead>
      <tbody>{rows.map((e) => (
        <tr key={e.eventId}>
          <td className="whitespace-nowrap text-gray-600">{fmtTime(e.occurredAt)}</td>
          <td><EventPill type={e.eventType} /></td>
          {showReader && <td className="font-medium">{e.readerCode}</td>}
          <td>{e.barcode && <span className="code">{e.barcode}</span>}</td>
          <td>{e.refId && <span className="code">{e.refId}</span>}</td>
          <td className="text-gray-600">{e.performedBy}</td>
          <td className="text-gray-600">{e.detail}</td>
        </tr>))}
      </tbody></table></div>
  );
}
