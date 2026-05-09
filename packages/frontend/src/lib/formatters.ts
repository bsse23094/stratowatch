export function formatFuel(fuel: number, max: number): string {
  const pct = max > 0 ? ((fuel / max) * 100).toFixed(0) : '0';
  return `${fuel.toFixed(0)}t (${pct}%)`;
}

export function formatTime(ms: number): string {
  const d = new Date(ms);
  return d.toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

export function formatTimeAgo(ts: number): string {
  const diff = Date.now() - ts;
  if (diff < 60000) return `${Math.floor(diff / 1000)}s ago`;
  if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
  return `${Math.floor(diff / 3600000)}h ago`;
}

export function formatDistance(nm: number): string {
  return `${nm.toFixed(1)} nm`;
}

export function formatETA(eta: number | null | undefined): string {
  if (!eta) return 'N/A';
  const hours = (eta - Date.now()) / 3600000;
  if (hours < 0) return 'Arrived';
  if (hours < 1) return `${(hours * 60).toFixed(0)}min`;
  return `${hours.toFixed(1)}h`;
}
