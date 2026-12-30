const COLOR_MAP = {
  indigo: 'bg-indigo-50 text-indigo-600',
  purple: 'bg-purple-50 text-purple-600',
  emerald: 'bg-emerald-50 text-emerald-600',
  amber: 'bg-amber-50 text-amber-600',
  rose: 'bg-rose-50 text-rose-600',
  sky: 'bg-sky-50 text-sky-600',
};

const StatCard = ({ title, value, subtitle, icon: Icon, color = 'indigo', badge = null }) => (
  <div className="card p-5 transition hover:shadow-soft">
    <div className="flex items-start justify-between gap-3">
      <div className="min-w-0">
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{title}</p>
        <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900">{value}</p>
        {subtitle && <p className="mt-1 text-xs text-slate-500">{subtitle}</p>}
      </div>
      {Icon && (
        <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${COLOR_MAP[color] || COLOR_MAP.indigo}`}>
          <Icon className="h-5 w-5" />
        </div>
      )}
    </div>
    {badge && <div className="mt-3 pt-3 border-t border-slate-100">{badge}</div>}
  </div>
);

export default StatCard;
