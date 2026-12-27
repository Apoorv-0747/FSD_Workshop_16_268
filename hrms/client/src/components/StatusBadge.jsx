const STYLES = {
  Active: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Inactive: 'bg-slate-100 text-slate-600 border-slate-200',
  Present: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Late: 'bg-amber-50 text-amber-700 border-amber-200',
  'Half Day': 'bg-orange-50 text-orange-700 border-orange-200',
  Absent: 'bg-rose-50 text-rose-700 border-rose-200',
  'On Leave': 'bg-sky-50 text-sky-700 border-sky-200',
  Pending: 'bg-amber-50 text-amber-700 border-amber-200',
  Approved: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Rejected: 'bg-rose-50 text-rose-700 border-rose-200',
  Paid: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  admin: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  manager: 'bg-sky-50 text-sky-700 border-sky-200',
  employee: 'bg-slate-100 text-slate-700 border-slate-200',
  Casual: 'bg-blue-50 text-blue-700 border-blue-200',
  Sick: 'bg-rose-50 text-rose-700 border-rose-200',
  Earned: 'bg-emerald-50 text-emerald-700 border-emerald-200',
};

export default function StatusBadge({ value, className = '' }) {
  const style = STYLES[value] || 'bg-slate-100 text-slate-700 border-slate-200';
  const label = value === 'admin' ? 'Admin / HR' : value ? value.charAt(0).toUpperCase() + value.slice(1) : '—';
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${style} ${className}`}
    >
      {label}
    </span>
  );
}
