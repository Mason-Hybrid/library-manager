const COLORS = {
  AVAILABLE: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20', RESERVED: 'bg-amber-50 text-amber-700 ring-amber-600/20',
  BORROWED: 'bg-sky-50 text-sky-700 ring-sky-600/20', ON_LOAN: 'bg-sky-50 text-sky-700 ring-sky-600/20',
  OVERDUE: 'bg-red-50 text-red-700 ring-red-600/20', DAMAGED: 'bg-orange-50 text-orange-700 ring-orange-600/20',
  LOST: 'bg-red-50 text-red-700 ring-red-600/20', OK: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  BAD: 'bg-red-50 text-red-700 ring-red-600/20', FULFILLED: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  RETURNED: 'bg-gray-50 text-gray-600 ring-gray-500/20', CANCELLED: 'bg-gray-50 text-gray-600 ring-gray-500/20',
  EXPIRED: 'bg-gray-50 text-gray-600 ring-gray-500/20',
};
export default function Status({ s, children }) {
  return (
    <span className={`pill ring-1 ring-inset ${COLORS[s] || 'bg-gray-50 text-gray-600 ring-gray-500/20'}`}>
      <span className="h-1.5 w-1.5 rounded-full bg-current" />{children}
    </span>
  );
}
