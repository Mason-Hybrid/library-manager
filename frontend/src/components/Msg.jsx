import { CheckCircle2, AlertTriangle, X } from './icons';

export default function Msg({ m, onClose, className = 'my-4', action }) {
  if (!m) return null;
  const ok = m.ok ?? false;
  const Icon = ok ? CheckCircle2 : AlertTriangle;
  return (
    <div
      role={ok ? 'status' : 'alert'}
      aria-live={ok ? 'polite' : 'assertive'}
      className={`fade-in flex items-start gap-3 rounded-[3px] border px-4 py-3 text-[14px] ${className} ${
        ok
          ? 'border-ok-border bg-ok-bg text-ok'
          : 'border-danger-border bg-danger-bg text-danger'
      }`}
    >
      <Icon className="mt-0.5 h-[18px] w-[18px] flex-none" strokeWidth={1.85} />
      <div className="min-w-0 flex-1 leading-snug">
        <div>{m.message}</div>
        {action && <div className="mt-2">{action}</div>}
      </div>
      {onClose && (
        <button
          type="button"
          className="rounded-[2px] p-1 opacity-75 hover:bg-black/5 hover:opacity-100 cursor-pointer"
          aria-label="Đóng thông báo"
          onClick={onClose}
        >
          <X className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}

export const fromError = (e) => ({ ok: false, code: e.code?.startsWith('MSG') ? e.code : null, message: e.message });
export const fromResult = (r) => ({ ok: true, code: r.code, message: r.message });
