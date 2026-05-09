const STATUS_COLORS: Record<string, string> = {
  normal: 'bg-green-500/20 text-green-400 border-green-500/30',
  rerouting: 'bg-cyan-500/20 text-cyan-400 border-cyan-500/30',
  distressed: 'bg-red-500/20 text-red-400 border-red-500/30 animate-pulse',
  insufficient_fuel: 'bg-amber-500/20 text-amber-400 border-amber-500/30',
  stopped: 'bg-gray-500/20 text-gray-400 border-gray-500/30',
  arrived: 'bg-purple-500/20 text-purple-400 border-purple-500/30',
  stranded: 'bg-red-500/20 text-red-400 border-red-500/30 animate-pulse',
  out_of_fuel: 'bg-red-500/20 text-red-400 border-red-500/30',
  info: 'bg-blue-500/20 text-blue-400 border-blue-500/30',
  warning: 'bg-amber-500/20 text-amber-400 border-amber-500/30',
  critical: 'bg-red-500/20 text-red-400 border-red-500/30',
};

export function StatusBadge({ status }: { status: string }) {
  const cls = STATUS_COLORS[status] || STATUS_COLORS.normal;
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-mono font-bold border ${cls}`}>
      {status.replace(/_/g, ' ').toUpperCase()}
    </span>
  );
}
