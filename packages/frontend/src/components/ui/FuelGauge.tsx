export function FuelGauge({ fuel, max, compact = false }: { fuel: number; max: number; compact?: boolean }) {
  const pct = max > 0 ? Math.max(0, Math.min(100, (fuel / max) * 100)) : 0;
  const color = pct > 50 ? 'bg-emerald-500/80' : pct > 20 ? 'bg-amber-500/85' : 'bg-red-500/85';

  return (
    <div className="flex w-full items-center gap-2">
      <div className={`${compact ? 'h-1.5' : 'h-2'} flex-1 overflow-hidden rounded-full bg-slate-200`}>
        <div className={`h-full ${color} rounded-full transition-all duration-500`} style={{ width: `${pct}%` }} />
      </div>
      <span className={`${compact ? 'w-8 text-[11px]' : 'w-12 text-xs'} text-right font-mono text-slate-500 tabular-nums`}>{pct.toFixed(0)}%</span>
    </div>
  );
}
