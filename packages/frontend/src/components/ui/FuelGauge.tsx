export function FuelGauge({ fuel, max }: { fuel: number; max: number }) {
  const pct = max > 0 ? Math.max(0, Math.min(100, (fuel / max) * 100)) : 0;
  const color = pct > 50 ? 'bg-green-500' : pct > 20 ? 'bg-amber-500' : 'bg-red-500';

  return (
    <div className="flex items-center gap-2 w-full">
      <div className="flex-1 h-2 bg-[#1e3a5f] rounded-full overflow-hidden">
        <div className={`h-full ${color} rounded-full transition-all duration-500`} style={{ width: `${pct}%` }} />
      </div>
      <span className="text-xs font-mono text-[#8892a4] w-12 text-right">{pct.toFixed(0)}%</span>
    </div>
  );
}
