import { CheckCircle2, AlertTriangle, X } from 'lucide-react';

// Khung thông báo kết quả thao tác (nội dung theo Bảng 3.12, không hiện mã MSG cho người dùng)
export default function Msg({ m, onClose }) {
  if (!m) return null;
  const ok = m.ok ?? false;
  const Icon = ok ? CheckCircle2 : AlertTriangle;
  return (
    <div role="status" className={`fade-in my-4 flex items-start gap-3 rounded-2xl border px-4 py-3.5 shadow-sm ${ok ? 'border-emerald-200 bg-emerald-50 text-emerald-900' : 'border-red-200 bg-red-50 text-red-900'}`}>
      <div className={`flex h-8 w-8 flex-none items-center justify-center rounded-full ${ok ? 'bg-emerald-100 text-emerald-600' : 'bg-red-100 text-red-600'}`}><Icon className="h-[18px] w-[18px]" /></div>
      <div className="flex-1 pt-1 leading-snug">{m.message}</div>
      {onClose && <button className="rounded-lg p-1 opacity-60 hover:bg-black/5 hover:opacity-100" aria-label="Đóng thông báo" onClick={onClose}><X className="h-4 w-4" /></button>}
    </div>
  );
}

export const fromError = (e) => ({ ok: false, code: e.code?.startsWith('MSG') ? e.code : null, message: e.message });
export const fromResult = (r) => ({ ok: true, code: r.code, message: r.message });
