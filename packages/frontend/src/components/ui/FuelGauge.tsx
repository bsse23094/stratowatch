export function FuelGauge({ fuel, max }: { fuel: number; max: number }) {
  const pct = max > 0 ? Math.max(0, Math.min(100, (fuel / max) * 100)) : 0;
  const color = pct > 50 ? 'bg-green-400' : pct > 20 ? 'bg-amber-400' : 'bg-red-400';

  return (
    <div className="flex items-center gap-2 w-full">
      <div className="flex-1 h-2 bg-[#223753] rounded-full overflow-hidden">
        <div className={`h-full ${color} rounded-full transition-all duration-500`} style={{ width: `${pct}%` }} />
      </div>
      <span className="text-xs font-mono text-[#93a4ba] w-12 text-right tabular-nums">{pct.toFixed(0)}%</span>
    </div>
  );
}
