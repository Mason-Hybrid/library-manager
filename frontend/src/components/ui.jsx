import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { X, Inbox, Search, LibEmblem } from './icons';

export { LibEmblem };

const TEXTBOOK_PALETTE = [
  ['#1E3A5F', '#142740', '#C9D8EA', '#DCE6F2'],
  ['#214E3D', '#163529', '#B9D6C9', '#DCEEE5'],
  ['#6D2622', '#4D1916', '#E4BEB9', '#F5DFDC'],
  ['#232B34', '#161B21', '#C4CCD5', '#E4E9EE'],
  ['#5C4018', '#3F2C0F', '#DFCBA8', '#F4EBDC'],
  ['#2E3B4E', '#1F2836', '#C6D1E0', '#E3E9F0'],
];

const REFERENCE_PALETTE = [
  ['#3B4652', '#283038', '#C6CFD8', '#E5EAF0'],
  ['#5E4B32', '#423422', '#DED1BC', '#F2ECE1'],
  ['#2F4F48', '#203732', '#BED4CE', '#DFECE8'],
  ['#4A3538', '#332426', '#D9C5C8', '#EFE4E6'],
  ['#2E3A46', '#1F2831', '#C2CCD6', '#E2E7EC'],
  ['#464642', '#30302D', '#CFCFC8', '#EBEBE6'],
];

const LOCAL_COVERS = new Set(['T01', 'T02', 'T03', 'T04', 'T05', 'T06', 'T07', 'T08', 'T09', 'T10', 'T11', 'T12', 'T13']);

const hash = (s = '') => [...String(s)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
export const colorsFor = (key) => TEXTBOOK_PALETTE[hash(key) % TEXTBOOK_PALETTE.length];

export function BookCover({ id, isbn, title, authors, publishYear, docType, size = 'md', className = '' }) {
  const [imgFailed, setImgFailed] = useState(false);
  useEffect(() => {
    setImgFailed(false);
  }, [id, isbn]);

  const upperId = String(id || '').toUpperCase();
  const cleanIsbn = String(isbn || '').replace(/[^0-9Xx]/g, '');
  const isValidRealIsbn = cleanIsbn.length === 13 || (cleanIsbn.length === 10 && !cleanIsbn.startsWith('978'));
  const src = LOCAL_COVERS.has(upperId)
    ? `/assets/covers/${upperId}.jpg`
    : (isValidRealIsbn ? `https://covers.openlibrary.org/b/isbn/${cleanIsbn}-M.jpg?default=false` : null);

  const dims = size === 'sm'
    ? 'h-[64px] w-[44px]'
    : size === 'lg'
      ? 'h-[228px] w-[156px]'
      : size === 'responsive'
        ? 'h-[126px] w-[86px] sm:h-[172px] sm:w-[118px]'
        : 'h-[172px] w-[118px]';

  if (src && !imgFailed) {
    return (
      <div className={`relative flex-none overflow-hidden rounded-[2px] bg-subtle ring-1 ring-inset ring-ink/15 shadow-book transition-transform duration-200 ${dims} ${className}`}>
        <img
          src={src}
          alt={`Bìa sách ${title || upperId}`}
          className="h-full w-full object-cover object-center"
          loading="lazy"
          onError={() => setImgFailed(true)}
        />
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-y-0 left-0 bg-gradient-to-r from-black/35 via-white/20 to-transparent ${size === 'sm' ? 'w-[5px]' : 'w-[9px]'}`}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 w-[3px] bg-gradient-to-l from-black/12 to-transparent"
        />
      </div>
    );
  }

  const isRef = docType === 'REFERENCE' || docType === 'Tham khảo';
  const palette = isRef ? REFERENCE_PALETTE : TEXTBOOK_PALETTE;
  const [base, spine, accentRule, textMuted] = palette[hash(upperId || title) % palette.length];
  const spineW = size === 'sm' ? 5 : size === 'lg' ? 11 : 9;
  const coverBg = {
    backgroundColor: base,
    backgroundImage: [
      `linear-gradient(90deg, ${spine} 0px, ${spine} ${spineW}px, rgba(255,255,255,0.22) ${spineW}px, rgba(255,255,255,0.08) ${spineW + 1}px, rgba(0,0,0,0) ${spineW + 3}px)`,
      'linear-gradient(180deg, rgba(255,255,255,0.05) 0%, rgba(0,0,0,0) 40%, rgba(0,0,0,0.16) 100%)',
    ].join(', '),
  };

  if (size === 'sm') {
    return (
      <div
        aria-hidden="true"
        className={`flex h-[64px] w-[44px] flex-none flex-col justify-between overflow-hidden rounded-[2px] pl-[9px] pr-1.5 py-1.5 ring-1 ring-inset ring-white/10 shadow-book ${className}`}
        style={coverBg}
      >
        <div className="h-[1px] w-full opacity-45" style={{ backgroundColor: accentRule }} />
        <span className="font-mono text-[10.5px] font-semibold leading-none tracking-[-0.02em]" style={{ color: '#F4F3EE' }}>
          {upperId || title?.slice(0, 3)}
        </span>
      </div>
    );
  }

  const label = docType === 'TEXTBOOK' || docType === 'Giáo trình'
    ? 'GIÁO TRÌNH'
    : isRef
      ? 'THAM KHẢO'
      : 'TÀI LIỆU';

  const padDims = size === 'lg'
    ? 'h-[228px] w-[156px] pl-[22px] pr-3.5 py-3.5'
    : size === 'responsive'
      ? 'h-[126px] w-[86px] pl-[13px] pr-2 py-2 sm:h-[172px] sm:w-[118px] sm:pl-[18px] sm:pr-2.5 sm:py-2.5'
      : 'h-[172px] w-[118px] pl-[18px] pr-2.5 py-2.5';

  const shortAuthor = authors ? String(authors).split(',')[0].trim() : '';

  return (
    <div
      aria-hidden="true"
      className={`relative flex flex-none flex-col justify-between overflow-hidden rounded-[2px] ring-1 ring-inset ring-white/10 shadow-book ${padDims} ${className}`}
      style={coverBg}
    >
      <div>
        <div className="flex items-center justify-between gap-1">
          <span
            className={`font-sans font-semibold tracking-[0.06em] truncate ${size === 'lg' ? 'text-[9.5px]' : 'text-[8px] sm:text-[8.5px]'}`}
            style={{ color: textMuted }}
          >
            {label}
          </span>
          <span className="h-1.5 w-1.5 flex-none rounded-[1px] bg-seal opacity-90" />
        </div>
        <div className="mt-1.5 h-[1px] w-full opacity-35" style={{ backgroundColor: accentRule }} />
      </div>

      <div className="my-auto py-1">
        <div
          className={`line-clamp-4 font-display font-semibold leading-[1.18] tracking-[-0.01em] ${
            size === 'lg' ? 'text-[15.5px]' : 'text-[11px] sm:text-[12.5px]'
          }`}
          style={{ color: '#F4F3EE' }}
        >
          {title}
        </div>
        {shortAuthor && (
          <div
            className={`mt-1 truncate font-sans ${size === 'lg' ? 'text-[10.5px]' : 'hidden sm:block sm:text-[9.5px]'}`}
            style={{ color: textMuted }}
          >
            {shortAuthor}
          </div>
        )}
      </div>

      <div>
        <div className="mb-1.5 h-[1px] w-full opacity-30" style={{ backgroundColor: accentRule }} />
        <div className="flex items-center justify-between gap-1 font-mono leading-none tabular">
          <span className={size === 'lg' ? 'text-[10.5px] font-semibold' : 'text-[9.5px] sm:text-[10px] font-semibold'} style={{ color: '#F4F3EE' }}>
            {upperId}
          </span>
          <span className={size === 'lg' ? 'text-[10px]' : 'text-[9px] sm:text-[9.5px]'} style={{ color: textMuted }}>
            {publishYear || 'NXB ĐH'}
          </span>
        </div>
      </div>
    </div>
  );
}

const initials = (s = '') => s.split(' ').filter(Boolean).slice(-2).map((w) => w[0]).join('').toUpperCase();

export function Avatar({ name, id, size = 9 }) {
  const [base] = colorsFor(id || name);
  const cls = {
    8: 'h-8 w-8 text-[11px]',
    9: 'h-9 w-9 text-[12px]',
    12: 'h-11 w-11 text-[14px]',
    14: 'h-[52px] w-[52px] text-[16px]',
  }[size] || 'h-9 w-9 text-[12px]';
  return (
    <div
      className={`flex flex-none items-center justify-center rounded-[3px] font-display font-semibold text-[#F2F2EE] ring-1 ring-ink/15 ${cls}`}
      style={{ backgroundColor: base }}
    >
      {initials(name) || '?'}
    </div>
  );
}

export function Empty({ icon: Icon = Inbox, emblem, title, hint, action, className = '' }) {
  return (
    <div className={`flex flex-col items-center justify-center rounded-[4px] border border-dashed border-ink/25 bg-surface/85 px-6 py-10 text-center ${className}`}>
      <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-[3px] border border-ink/15 bg-subtle text-ink-secondary">
        {emblem ? <LibEmblem name={emblem} className="h-6 w-6 text-brand" /> : <Icon className="h-5 w-5" strokeWidth={1.75} />}
      </div>
      <div className="font-display text-[19px] font-semibold text-ink">{title}</div>
      {hint && <div className="mt-1 max-w-md text-[13px] text-ink-secondary">{hint}</div>}
      {action && <div className="mt-4 flex flex-wrap justify-center gap-2">{action}</div>}
    </div>
  );
}

export function Stat({ icon: Icon, value, label, tone = 'neutral', warn = false, hint, to }) {
  const iconTone = {
    ok: 'text-ok',
    loan: 'text-loan',
    brass: 'text-brass',
    danger: 'text-danger',
    neutral: 'text-ink-muted',
  }[tone] || 'text-ink-muted';

  const body = (
    <>
      <div className="flex min-h-[32px] items-start justify-between gap-2 border-b border-rule pb-2">
        <span className="font-sans text-[12.5px] font-semibold leading-snug text-ink-secondary">{label}</span>
        {Icon && <Icon className={`h-4 w-4 flex-none ${warn ? 'text-danger' : iconTone}`} strokeWidth={1.75} />}
      </div>
      <div className="mt-3 flex items-baseline gap-2">
        <span className={`font-display text-[32px] font-semibold leading-none tabular ${warn ? 'text-danger' : 'text-ink'}`}>
          {value}
        </span>
        {hint && <span className="text-[12px] text-ink-muted truncate">{hint}</span>}
      </div>
    </>
  );

  const cls = `ledger-tile flex flex-col justify-between ${warn ? 'border-danger-border bg-danger-bg/60' : ''} ${
    to ? 'transition hover:border-brand hover:shadow-card-hover cursor-pointer' : ''
  }`;

  return to ? <Link to={to} className={cls}>{body}</Link> : <div className={cls}>{body}</div>;
}

export function Section({ title, icon: Icon, count, action, children, className = 'mt-8' }) {
  return (
    <section className={className}>
      <div className="mb-3.5 flex flex-wrap items-center justify-between gap-3 border-b border-ink/20 pb-2.5">
        <h2 className="flex items-center gap-2 font-display text-[23px] font-semibold text-ink">
          {Icon && <Icon className="h-[18px] w-[18px] text-brand" strokeWidth={1.75} />}
          <span>{title}</span>
          {count !== undefined && (
            <span className="ml-1 rounded-[2px] border border-ink/20 bg-subtle px-2 py-0.5 font-mono text-[11px] font-semibold text-ink tabular">
              {count}
            </span>
          )}
        </h2>
        {action}
      </div>
      {children}
    </section>
  );
}

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function useFocusTrap(active, ref, onEscape) {
  useEffect(() => {
    if (!active) return;
    const prevFocus = document.activeElement;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const container = ref.current;
    const focusables = container ? [...container.querySelectorAll(FOCUSABLE)] : [];
    const target = focusables.find((el) => el.getAttribute('data-autofocus') === 'true') || focusables[0] || container;
    if (target && typeof target.focus === 'function') {
      requestAnimationFrame(() => target.focus());
    }

    const onKey = (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onEscape?.();
        return;
      }
      if (e.key === 'Tab' && container) {
        const list = [...container.querySelectorAll(FOCUSABLE)];
        if (!list.length) {
          e.preventDefault();
          return;
        }
        const first = list[0];
        const last = list[list.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
      if (prevFocus && typeof prevFocus.focus === 'function') {
        prevFocus.focus();
      }
    };
  }, [active, ref, onEscape]);
}

export function Modal({ title, onClose, children, footer, wide = false, onSubmit }) {
  const panelRef = useRef(null);
  useFocusTrap(true, panelRef, onClose);

  const inner = (
    <>
      <div className="min-h-0 flex-1 overflow-y-auto px-6 py-4">{children}</div>
      {footer && (
        <div className="flex flex-none flex-wrap justify-end gap-2 rounded-b-[4px] border-t border-rule bg-canvas/80 px-6 py-3.5">
          {footer}
        </div>
      )}
    </>
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-[#0D0F11]/55 backdrop-blur-[2px]" onClick={onClose} />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        className={`fade-in relative flex max-h-[calc(100vh-2rem)] w-full flex-col overflow-hidden rounded-[4px] border border-ink/35 bg-surface shadow-modal focus:outline-none ${wide ? 'max-w-3xl' : 'max-w-lg'}`}
      >
        <div className="flex flex-none items-center justify-between border-b border-ink/15 bg-canvas/60 px-6 py-3.5">
          <h2 className="font-display text-[21px] font-semibold text-ink">{title}</h2>
          <button type="button" className="btn-icon" aria-label="Đóng" onClick={onClose}><X className="h-4 w-4" /></button>
        </div>
        {onSubmit ? <form onSubmit={onSubmit} noValidate={false} className="flex min-h-0 flex-1 flex-col">{inner}</form> : inner}
      </div>
    </div>
  );
}

export function Switch({ checked, onChange, label, hint, disabled = false }) {
  return (
    <div className="flex items-center gap-4">
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={`relative h-6 w-11 flex-none rounded-full border transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
          checked ? 'border-brand bg-brand' : 'border-ink/30 bg-subtle'
        }`}
      >
        <span className={`absolute top-[3px] h-4 w-4 rounded-full bg-white shadow-sm transition-all ${checked ? 'left-[23px]' : 'left-[3px]'}`} />
      </button>
      <div>
        <div className="text-[15px] font-semibold text-ink">{label}</div>
        {hint && <div className="text-[13px] font-normal text-ink-secondary">{hint}</div>}
      </div>
    </div>
  );
}

export function StackBar({ parts, total, className = 'h-2' }) {
  return (
    <div className={`flex overflow-hidden rounded-[2px] border border-ink/10 bg-subtle ${className}`}>
      {parts.map((p) => p.n > 0 && (
        <div
          key={p.label}
          title={`${p.label}: ${p.n}`}
          className={p.cls}
          style={{ width: `${(p.n / Math.max(total, 1)) * 100}%` }}
        />
      ))}
    </div>
  );
}

export function Segmented({ value, onChange, options, ariaLabel, fullWidth = false }) {
  const move = (e, idx) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    e.preventDefault();
    const next = e.key === 'ArrowRight'
      ? (idx + 1) % options.length
      : (idx - 1 + options.length) % options.length;
    onChange(options[next].value);
    const group = e.currentTarget.parentElement;
    const btns = group ? [...group.querySelectorAll('button')] : [];
    btns[next]?.focus();
  };

  return (
    <div
      className={`rounded-[3px] border border-ink/20 bg-subtle p-1 ${fullWidth ? 'grid w-full gap-1' : 'inline-flex flex-wrap gap-1'}`}
      style={fullWidth ? { gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` } : undefined}
      role="radiogroup"
      aria-label={ariaLabel}
    >
      {options.map((o, idx) => {
        const active = value === o.value;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={active}
            tabIndex={active ? 0 : -1}
            onKeyDown={(e) => move(e, idx)}
            onClick={() => onChange(o.value)}
            className={`inline-flex min-h-[40px] sm:min-h-[34px] min-w-0 items-center justify-center gap-1 sm:gap-1.5 rounded-[2px] px-1.5 sm:px-3 py-1.5 text-[12px] sm:text-[12.5px] font-semibold transition cursor-pointer ${
              active ? `bg-surface border border-ink/25 shadow-sm ${o.active || 'text-ink'}` : 'border border-transparent text-ink-secondary hover:text-ink'
            }`}
          >
            {o.icon && <o.icon className={`h-3.5 w-3.5 flex-none ${fullWidth ? 'hidden sm:block' : ''}`} />}
            <span className="truncate">{o.label}</span>
          </button>
        );
      })}
    </div>
  );
}

export function SearchInput({
  id,
  value,
  onChange,
  placeholder,
  ariaLabel,
  onClear,
  onSubmit,
  submitLabel,
  className = '',
  inputClassName = '',
  inputRef,
  list,
  autoFocus,
}) {
  const clear = () => {
    if (onClear) onClear();
    else onChange('');
  };

  const inner = (
    <div className={`relative flex-1 min-w-0 ${className}`}>
      <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" strokeWidth={1.85} />
      <input
        id={id}
        ref={inputRef}
        list={list}
        autoFocus={autoFocus}
        className={`input pl-10 ${value ? 'pr-10' : ''} ${inputClassName}`}
        aria-label={ariaLabel || placeholder}
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
      {value && (
        <button
          type="button"
          aria-label="Xóa từ khóa"
          onClick={clear}
          className="absolute right-1.5 top-1/2 -translate-y-1/2 flex h-8 w-8 items-center justify-center rounded-[2px] text-ink-muted hover:bg-subtle hover:text-ink cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      )}
    </div>
  );

  if (!onSubmit) return inner;

  return (
    <form className="flex items-stretch gap-2" onSubmit={(e) => { e.preventDefault(); onSubmit(); }}>
      {inner}
      <button type="submit" className="btn-pri px-4 sm:px-5">{submitLabel || 'Tìm'}</button>
    </form>
  );
}

export function Tabs({ tabs, value, onChange, ariaLabel, className = 'mb-6' }) {
  const onKeyDown = (e, idx) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    e.preventDefault();
    const next = e.key === 'ArrowRight'
      ? (idx + 1) % tabs.length
      : (idx - 1 + tabs.length) % tabs.length;
    onChange(tabs[next].value);
    const parent = e.currentTarget.parentElement;
    parent?.querySelectorAll('[role="tab"]')[next]?.focus();
  };

  return (
    <div className={`flex flex-wrap gap-1 border-b border-ink/20 ${className}`} role="tablist" aria-label={ariaLabel}>
      {tabs.map((t, idx) => {
        const active = value === t.value;
        return (
          <button
            key={t.value}
            type="button"
            role="tab"
            aria-selected={active}
            tabIndex={active ? 0 : -1}
            onKeyDown={(e) => onKeyDown(e, idx)}
            onClick={() => onChange(t.value)}
            className={`relative -mb-px inline-flex min-h-[44px] sm:min-h-[40px] items-center gap-2 border-b-2 px-4 py-2 text-[13.5px] font-semibold transition cursor-pointer ${
              active
                ? 'border-brand text-brand bg-surface'
                : 'border-transparent text-ink-secondary hover:text-ink hover:bg-subtle/50'
            }`}
          >
            {t.icon && <t.icon className="h-4 w-4 flex-none" strokeWidth={1.75} />}
            <span>{t.label}</span>
            {t.count !== undefined && (
              <span className={`rounded-[2px] px-1.5 py-0.5 font-mono text-[11px] tabular ${
                active ? 'bg-brand-mist text-brand' : 'bg-subtle text-ink-secondary'
              }`}>
                {t.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export function SkeletonCards({ count = 4 }) {
  return (
    <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3" aria-busy="true" aria-label="Đang tải dữ liệu">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="card flex gap-4 p-4 animate-pulse">
          <div className="h-[126px] w-[86px] sm:h-[172px] sm:w-[118px] flex-none rounded-[2px] bg-subtle" />
          <div className="flex flex-1 flex-col gap-2.5">
            <div className="h-3 w-20 rounded-[2px] bg-subtle" />
            <div className="h-5 w-4/5 rounded-[2px] bg-subtle" />
            <div className="h-3.5 w-1/2 rounded-[2px] bg-subtle" />
            <div className="mt-auto h-8 w-full rounded-[2px] bg-subtle" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function SkeletonTable({ rows = 5, cols = 5 }) {
  return (
    <div className="table-wrap p-4 space-y-3 animate-pulse" aria-busy="true" aria-label="Đang tải bảng dữ liệu">
      {Array.from({ length: rows }).map((_, r) => (
        <div key={r} className="grid gap-3" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
          {Array.from({ length: cols }).map((__, c) => (
            <div key={c} className="h-5 rounded-[2px] bg-subtle" />
          ))}
        </div>
      ))}
    </div>
  );
}
