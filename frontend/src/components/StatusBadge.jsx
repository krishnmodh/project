const COLOR_MAP = {
  // Intent levels
  High: 'bg-rose-100 text-rose-800 border-rose-200',
  Medium: 'bg-amber-100 text-amber-800 border-amber-200',
  Low: 'bg-slate-100 text-slate-700 border-slate-200',

  // Lead statuses
  New: 'bg-sky-100 text-sky-800 border-sky-200',
  Contacted: 'bg-indigo-100 text-indigo-800 border-indigo-200',
  Qualified: 'bg-violet-100 text-violet-800 border-violet-200',
  Proposal: 'bg-amber-100 text-amber-800 border-amber-200',
  Negotiation: 'bg-orange-100 text-orange-800 border-orange-200',
  Converted: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  Lost: 'bg-slate-200 text-slate-700 border-slate-300',

  // Campaigns & Tasks & Companies
  Active: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  Draft: 'bg-slate-100 text-slate-700 border-slate-200',
  Paused: 'bg-amber-100 text-amber-800 border-amber-200',
  Completed: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  Pending: 'bg-amber-100 text-amber-800 border-amber-200',
  'In Progress': 'bg-blue-100 text-blue-800 border-blue-200',
  Cancelled: 'bg-slate-200 text-slate-600 border-slate-300',
  Prospect: 'bg-sky-100 text-sky-800 border-sky-200',
  Customer: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  Inactive: 'bg-slate-200 text-slate-600 border-slate-300',
  Archived: 'bg-slate-200 text-slate-500 border-slate-300',
  Critical: 'bg-rose-100 text-rose-800 border-rose-200',
  Targeted: 'bg-slate-100 text-slate-700 border-slate-200',
  Engaged: 'bg-indigo-100 text-indigo-800 border-indigo-200',
};

export default function StatusBadge({ value, prefix = '' }) {
  const cls = COLOR_MAP[value] || 'bg-slate-100 text-slate-700 border-slate-200';
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${cls}`}
    >
      {prefix}
      {value}
    </span>
  );
}
