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
    u === 'immediate' ? 'text-red-400' : u === 'soon' ? 'text-amber-400' : 'text-[#8892a4]';

  return (
    <Card
      title="🤖 AI ADVISOR"
      actions={
        <Button size="sm" variant="ghost" onClick={refresh} disabled={loading}>
          <RefreshCw size={12} className={loading ? 'animate-spin' : ''} />
        </Button>
      }
    >
      {recs.length === 0 ? (
        <div className="text-center py-4">
          <Brain className="w-8 h-8 mx-auto text-[#1e3a5f] mb-2" />
          <p className="text-xs text-[#8892a4]">Click refresh to get AI recommendations</p>
        </div>
      ) : (
        <div className="space-y-2">
          {recs.map((rec, i) => (
            <div key={i} className="p-2 bg-[#0a1628] rounded border border-[#1e3a5f] text-xs">
              <div className="flex items-center gap-2 mb-1">
                <span className={`font-bold ${urgencyColor(rec.urgency)}`}>P{rec.priority}</span>
                {rec.shipId && <span className="font-mono text-cyan-400">{rec.shipId}</span>}
                <span className="text-[#8892a4] uppercase">{rec.type}</span>
              </div>
              <p className="text-white/90">{rec.summary}</p>
              <p className="text-[#8892a4] mt-1">{rec.reasoning}</p>
              {rec.suggestedAction && (
                <p className="text-cyan-400/80 mt-1">→ {rec.suggestedAction}</p>
              )}
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}
