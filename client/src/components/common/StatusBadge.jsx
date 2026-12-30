import { STATUS_STYLES } from '../../utils/formatters';

const StatusBadge = ({ status, className = '' }) => {
  const style = STATUS_STYLES[status] || {
    label: status || 'Unknown',
    bg: 'bg-slate-100',
    text: 'text-slate-700',
    border: 'border-slate-200',
    dot: 'bg-slate-400',
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${style.bg} ${style.text} ${style.border} ${className}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${style.dot} ${status === 'SERVING' ? 'animate-pulse' : ''}`} />
      {style.label}
    </span>
  );
};

export default StatusBadge;
