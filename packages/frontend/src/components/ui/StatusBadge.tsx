const STATUS_COLORS: Record<string, string> = {
  normal: 'status-badge--success',
  rerouting: 'status-badge--primary',
  distressed: 'status-badge--critical animate-pulse',
  insufficient_fuel: 'status-badge--warning',
  stopped: 'status-badge--muted',
  arrived: 'status-badge--primary',
  stranded: 'status-badge--critical animate-pulse',
  out_of_fuel: 'status-badge--critical',
  info: 'status-badge--primary',
  warning: 'status-badge--warning',
  critical: 'status-badge--critical',
};

export function StatusBadge({ status }: { status: string }) {
  const cls = STATUS_COLORS[status] || STATUS_COLORS.normal;
  return (
    <span className={`status-badge ${cls}`}>
      {status.replace(/_/g, ' ').toUpperCase()}
    </span>
  );
}
