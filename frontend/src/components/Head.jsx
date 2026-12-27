import { Link } from 'react-router-dom';

export default function Head({ title, lead, actions, breadcrumb }) {
  return (
    <div className="mb-7 border-b border-ink/25 pb-5">
      {breadcrumb?.length > 0 && (
        <nav aria-label="Đường dẫn" className="mb-2.5 flex flex-wrap items-center gap-1.5 font-sans text-[12.5px] text-ink-muted">
          {breadcrumb.map((b, i) => (
            <span key={b.label} className="inline-flex items-center gap-1.5">
              {i > 0 && <span aria-hidden="true">/</span>}
              {b.to ? (
                <Link to={b.to} className="font-medium text-ink-secondary hover:text-brand underline-offset-2 hover:underline">
                  {b.label}
                </Link>
              ) : (
                <span className="font-semibold text-ink">{b.label}</span>
              )}
            </span>
          ))}
        </nav>
      )}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="font-display text-[32px] sm:text-[38px] font-semibold leading-[1.08] tracking-[-0.028em] text-ink">{title}</h1>
          {lead && <p className="mt-2 max-w-[66ch] text-[14px] leading-relaxed text-ink-secondary">{lead}</p>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
    </div>
  );
}
