const COLORS = {
  AVAILABLE: 'bg-ok-bg text-ok border border-ok-border',
  RESERVED: 'bg-brass-bg text-brass border border-brass-border',
  BORROWED: 'bg-loan-bg text-loan border border-loan-border',
  ON_LOAN: 'bg-loan-bg text-loan border border-loan-border',
  READ_ONLY: 'bg-readonly-bg text-readonly border border-readonly-border',
  OVERDUE: 'bg-danger-bg text-danger border border-danger-border',
  DAMAGED: 'bg-warn-bg text-warn border border-warn-border',
  LOST: 'bg-danger-bg text-danger border border-danger-border',
  OK: 'bg-ok-bg text-ok border border-ok-border',
  BAD: 'bg-danger-bg text-danger border border-danger-border',
  FULFILLED: 'bg-ok-bg text-ok border border-ok-border',
  RETURNED: 'bg-subtle text-ink-secondary border border-ink/20',
  CANCELLED: 'bg-subtle text-ink-secondary border border-ink/20',
  EXPIRED: 'bg-subtle text-ink-secondary border border-ink/20',
};

export default function Status({ s, children }) {
  return (
    <span className={`pill ${COLORS[s] || 'bg-subtle text-ink-secondary border border-ink/20'}`}>
      <span className="h-1.5 w-1.5 rounded-[1px] bg-current" aria-hidden="true" />
      {children}
    </span>
  );
}
