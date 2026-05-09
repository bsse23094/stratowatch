import { useState } from 'react';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import { api } from '../../lib/api';
import { Brain, RefreshCw } from 'lucide-react';
import type { AIAdvisorRecommendation } from '../../types';

export function AIAdvisor() {
  const [recs, setRecs] = useState<AIAdvisorRecommendation[]>([]);
  const [loading, setLoading] = useState(false);

  const refresh = async () => {
    setLoading(true);
    try {
      const data: any = await api.advisor();
      setRecs(data.recommendations || []);
    } catch { /* fallback */ }
    setLoading(false);
  };

  const urgencyColor = (u: string) =>
    u === 'immediate' ? 'text-[#ff6f86]' : u === 'soon' ? 'text-amber-400' : 'text-[#8892a4]';

  return (
    <Card
      title="AI Advisor"
      actions={
        <Button size="sm" variant="ghost" onClick={refresh} disabled={loading}>
          <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
        </Button>
      }
    >
      {recs.length === 0 ? (
        <div className="text-center py-5">
          <Brain className="w-9 h-9 mx-auto text-cyan-300/35 mb-2" />
          <p className="text-xs text-[#93a4ba]">Generate prioritized command recommendations.</p>
        </div>
      ) : (
        <div className="space-y-2">
          {recs.map((rec, i) => (
            <div key={i} className="p-3 bg-white/[0.035] rounded-md border border-white/[0.07] text-xs">
              <div className="flex items-center gap-2 mb-1">
                <span className={`font-bold ${urgencyColor(rec.urgency)}`}>P{rec.priority}</span>
                {rec.shipId && <span className="font-mono text-cyan-400">{rec.shipId}</span>}
                <span className="text-[#93a4ba] uppercase tracking-[0.12em]">{rec.type}</span>
              </div>
              <p className="text-white/90">{rec.summary}</p>
              <p className="text-[#93a4ba] mt-1 leading-relaxed">{rec.reasoning}</p>
              {rec.suggestedAction && (
                <p className="text-cyan-300/90 mt-1.5">{rec.suggestedAction}</p>
              )}
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}
