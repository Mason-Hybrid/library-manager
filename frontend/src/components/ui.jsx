import { useEffect } from 'react';
import { X, Inbox } from 'lucide-react';

const PALETTE = [['#05432b', '#00a862'], ['#1e3a8a', '#3b82f6'], ['#7c2d12', '#f97316'], ['#581c87', '#a855f7'], ['#134e4a', '#14b8a6'], ['#831843', '#ec4899'], ['#713f12', '#eab308']];
const hash = (s = '') => [...String(s)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
export const colorsFor = (key) => PALETTE[hash(key) % PALETTE.length];

// Bìa sách vẽ bằng CSS từ mã sách (dữ liệu mẫu không có ảnh bìa thật)
export function BookCover({ id, title, docType, size = 'md' }) {
  const [a, b] = colorsFor(id || title);
  const bg = { background: `linear-gradient(150deg, ${b}, ${a})` };
  if (size === 'sm') {
    return (
      <div className="relative flex h-14 w-10 flex-none items-end overflow-hidden rounded-r-md rounded-l-sm p-1 text-white shadow" style={bg}>
        <div className="absolute inset-y-0 left-0 w-1 bg-black/20" />
        <span className="line-clamp-3 pl-1 font-display text-[7px] font-bold leading-tight">{title}</span>
      </div>
    );
  }
  const label = docType === 'TEXTBOOK' || docType === 'Giáo trình' ? 'Giáo trình' : docType ? 'Tham khảo' : '';
  const dims = size === 'lg' ? 'min-h-[200px] w-[140px] p-4' : 'min-h-[150px] w-[108px] p-3';
  return (
    <div className={`relative flex h-full flex-none flex-col justify-between overflow-hidden rounded-r-lg rounded-l-sm text-white shadow-md ${dims}`} style={bg}>
      <div className="absolute inset-y-0 left-0 w-2 bg-black/20" />
      <div className="pl-1.5 text-[10px] font-semibold uppercase tracking-widest opacity-80">{label}</div>
      <div className={`line-clamp-4 pl-1.5 font-display font-bold leading-snug ${size === 'lg' ? 'text-base' : 'text-[13px]'}`}>{title}</div>
      <div className="pl-1.5 text-[10px] opacity-75">{id}</div>
    </div>
  );
}

const initials = (s = '') => s.split(' ').filter(Boolean).slice(-2).map((w) => w[0]).join('').toUpperCase();
export function Avatar({ name, id, size = 9 }) {
  const [a, b] = colorsFor(id || name);
  const cls = { 8: 'h-8 w-8 text-xs', 9: 'h-9 w-9 text-sm', 12: 'h-12 w-12 text-base', 14: 'h-14 w-14 text-lg' }[size];
  return <div className={`flex flex-none items-center justify-center rounded-full font-display font-bold text-white ${cls}`} style={{ background: `linear-gradient(135deg, ${b}, ${a})` }}>{initials(name) || '?'}</div>;
}

export function Empty({ icon: Icon = Inbox, title, hint, className = '' }) {
  return (
    <div className={`flex flex-col items-center justify-center rounded-2xl border border-dashed border-gray-300 bg-white/60 px-6 py-10 text-center ${className}`}>
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-gray-100 text-gray-400"><Icon className="h-6 w-6" /></div>
      <div className="font-semibold text-gray-700">{title}</div>
      {hint && <div className="mt-1 max-w-sm text-sm text-gray-500">{hint}</div>}
    </div>
  );
}

const TONES = {
  green: 'bg-emerald-100 text-emerald-700', teal: 'bg-teal-100 text-teal-700', sky: 'bg-sky-100 text-sky-700', amber: 'bg-amber-100 text-amber-700',
  red: 'bg-red-100 text-red-700', violet: 'bg-violet-100 text-violet-700', gray: 'bg-gray-100 text-gray-500',
};
export function Stat({ icon: Icon, value, label, tone = 'green', warn = false, hint }) {
  return (
    <div className={`card flex items-center gap-4 p-4 ${warn ? 'border-red-200 bg-red-50/40' : ''}`}>
      <div className={`flex h-12 w-12 flex-none items-center justify-center rounded-2xl ${TONES[tone]}`}><Icon className="h-6 w-6" /></div>
      <div className="min-w-0">
        <div className={`font-display text-3xl font-bold leading-none ${warn ? 'text-red-600' : ''}`}>{value}</div>
        <div className="mt-1 text-sm text-gray-500">{label}</div>
        {hint && <div className="text-xs text-gray-400">{hint}</div>}
      </div>
    </div>
  );
}

export function Section({ title, icon: Icon, count, action, children, className = 'mt-8' }) {
  return (
    <section className={className}>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 text-xl">
          {Icon && <Icon className="h-5 w-5 text-brand" />}{title}
          {count !== undefined && <span className="rounded-full bg-gray-200/70 px-2 py-0.5 font-sans text-xs font-semibold text-gray-600">{count}</span>}
        </h3>
        {action}
      </div>
      {children}
    </section>
  );
}

export function Modal({ title, onClose, children, footer, wide = false }) {
  useEffect(() => {
    const k = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto p-4 sm:items-center">
      <div className="fixed inset-0 bg-[#032a1b]/40 backdrop-blur-sm" onClick={onClose} />
      <div role="dialog" aria-modal="true" aria-label={title} className={`fade-in relative w-full rounded-2xl bg-white shadow-2xl ${wide ? 'max-w-3xl' : 'max-w-lg'}`}>
        <div className="flex items-center justify-between border-b border-gray-100 px-6 py-4">
          <h3 className="text-xl">{title}</h3>
          <button className="btn-icon" aria-label="Đóng" onClick={onClose}><X className="h-5 w-5" /></button>
        </div>
        <div className="px-6 py-5">{children}</div>
        {footer && <div className="flex justify-end gap-2 rounded-b-2xl border-t border-gray-100 bg-gray-50/70 px-6 py-4">{footer}</div>}
      </div>
    </div>
  );
}

export function Switch({ checked, onChange, label, hint }) {
  return (
    <label className="flex cursor-pointer items-center gap-4">
      <button type="button" role="switch" aria-checked={checked} onClick={() => onChange(!checked)}
        className={`relative h-7 w-12 flex-none rounded-full transition ${checked ? 'bg-brand' : 'bg-gray-300'}`}>
        <span className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all ${checked ? 'left-6' : 'left-1'}`} />
      </button>
      <span><span className="block text-base font-semibold text-ink">{label}</span>{hint && <span className="block text-sm font-normal text-gray-500">{hint}</span>}</span>
    </label>
  );
}

// Thanh xếp chồng: [{n, cls, label}]
export function StackBar({ parts, total, className = 'h-2' }) {
  return (
    <div className={`flex overflow-hidden rounded-full bg-gray-100 ${className}`}>
      {parts.map((p) => p.n > 0 && <div key={p.label} title={`${p.label}: ${p.n}`} className={p.cls} style={{ width: `${(p.n / Math.max(total, 1)) * 100}%` }} />)}
    </div>
  );
}

export function Segmented({ value, onChange, options }) {
  return (
    <div className="inline-flex flex-wrap gap-1 rounded-xl bg-gray-100 p-1" role="radiogroup">
      {options.map((o) => (
        <button key={o.value} type="button" role="radio" aria-checked={value === o.value} onClick={() => onChange(o.value)}
          className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold transition ${value === o.value ? `bg-white shadow-sm ${o.active || 'text-ink'}` : 'text-gray-500 hover:text-ink'}`}>
          {o.icon && <o.icon className="h-4 w-4" />}{o.label}
        </button>
      ))}
    </div>
  );
}
