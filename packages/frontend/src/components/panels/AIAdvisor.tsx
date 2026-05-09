import { useState } from 'react';
import { Button } from '../ui/Button';
import { api } from '../../lib/api';
import { Brain, RefreshCw, Send, Sparkles } from 'lucide-react';
import type { AIAdvisorRecommendation } from '../../types';
import { useApp } from '../../contexts/SocketContext';

type ChatMessage = { role: 'ai' | 'user'; text: string };
type AdvisorResponse = { recommendations: AIAdvisorRecommendation[] };
type AdvisorChatResponse = { answer: string; source?: 'groq' | 'fallback'; model?: string };

export function AIAdvisor() {
  const { ships, alerts, weather } = useApp();
  const [recs, setRecs] = useState<AIAdvisorRecommendation[]>([]);
  const [loading, setLoading] = useState(false);
  const [chatLoading, setChatLoading] = useState(false);
  const [prompt, setPrompt] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([
    { role: 'ai', text: 'Monitoring fleet risk, fuel reachability, alerts, and weather.' },
  ]);

  const refresh = async () => {
    setLoading(true);
    try {
      const data = await api.advisor() as AdvisorResponse;
      setRecs(data.recommendations || []);
    } catch { /* fallback */ }
    setLoading(false);
  };

  const urgencyColor = (u: string) =>
    u === 'immediate' ? 'text-red-600' : u === 'soon' ? 'text-amber-600' : 'text-slate-500';

  const askAdvisor = async () => {
    const clean = prompt.trim();
    if (!clean || chatLoading) return;
    const userMessage: ChatMessage = { role: 'user', text: clean };
    setMessages(prev => [...prev, userMessage].slice(-6));
    setPrompt('');
    setChatLoading(true);
    try {
      const data = await api.advisorChat(clean) as AdvisorChatResponse;
      const sourceNote = data.source === 'fallback' ? ' [local live-state fallback]' : data.source === 'groq' ? ` [Groq ${data.model || ''}]` : '';
      const aiMessage: ChatMessage = { role: 'ai', text: `${data.answer || 'No advisor response returned.'}${sourceNote}` };
      setMessages(prev => [...prev, aiMessage].slice(-6));
    } catch {
      const fallback = buildLocalAdvisorAnswer(clean, ships, alerts, weather);
      const failureMessage: ChatMessage = { role: 'ai', text: fallback };
      setMessages(prev => [...prev, failureMessage].slice(-6));
    } finally {
      setChatLoading(false);
    }
  };

  return (
    <section className="ops-section ai-workspace">
      <div className="ops-section__heading ai-heading">
        <div>
          <p>AI Advisor</p>
          <span>Ask for triage, routing, or briefing support</span>
        </div>
        <Button size="sm" variant="ghost" onClick={refresh} disabled={loading}>
          <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
        </Button>
      </div>
      <div className="ai-chat minimal-ai">
        <div className="ai-chat__header">
          <Sparkles size={15} />
          <span>Fleet Copilot</span>
        </div>
        <div className="ai-chat__messages">
          {messages.map((message, index) => (
            <div key={index} className={`ai-message ai-message--${message.role}`}>
              {message.text}
            </div>
          ))}
        </div>
        <div className="ai-chat__composer">
          <input
            value={prompt}
            onChange={e => setPrompt(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter') askAdvisor(); }}
            placeholder="Ask a command question..."
            disabled={chatLoading}
          />
          <Button size="sm" onClick={askAdvisor} disabled={chatLoading}>
            {chatLoading ? <RefreshCw size={13} className="animate-spin" /> : <Send size={13} />}
          </Button>
        </div>
      </div>

      {recs.length === 0 ? (
        <div className="ai-empty-state">
          <Brain size={28} />
          <p>Ready for recommendations</p>
          <span>Generate a concise top-three command brief from current fleet state.</span>
          <Button className="mt-4" size="sm" onClick={refresh} disabled={loading}>
            <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
            Generate
          </Button>
        </div>
      ) : (
        <div className="ai-recommendation-list">
          {recs.slice(0, 3).map((rec, i) => (
            <article key={i} className="ai-rec-card">
              <div className="mb-2 flex min-w-0 items-center gap-2">
                <span className={`font-bold ${urgencyColor(rec.urgency)}`}>P{rec.priority}</span>
                {rec.shipId && <span className="font-mono" style={{ color: 'var(--primary)' }}>{rec.shipId}</span>}
                <span className="truncate text-xs uppercase tracking-[0.12em]" style={{ color: 'var(--text-muted)' }}>{rec.type}</span>
                <span className={`ml-auto rounded border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.1em] ${urgencyColor(rec.urgency)} border-current/30`}>
                  {rec.urgency}
                </span>
              </div>
              <p className="font-semibold" style={{ color: 'var(--text)' }}>{rec.summary}</p>
              <p className="mt-1 line-clamp-2 leading-relaxed" style={{ color: 'var(--text-muted)' }}>{rec.reasoning}</p>
              {rec.suggestedAction && (
                <p className="mt-2 rounded-sm border p-2" style={{ background: 'var(--primary-soft)', borderColor: 'var(--border)', color: 'var(--primary)' }}>{rec.suggestedAction}</p>
              )}
            </article>
          ))}
        </div>
      )}
    </section>
  );
}

function buildLocalAdvisorAnswer(prompt: string, ships: ReturnType<typeof useApp>['ships'], alerts: ReturnType<typeof useApp>['alerts'], weather: ReturnType<typeof useApp>['weather']) {
  const lower = prompt.toLowerCase();
  const activeAlerts = alerts.filter(alert => !alert.acknowledged && !alert.resolvedAt);
  const critical = activeAlerts.filter(alert => alert.severity === 'critical');
  const lowFuel = ships
    .filter(ship => ship.maxFuel > 0 && ship.fuel / ship.maxFuel < 0.25)
    .sort((a, b) => (a.fuel / a.maxFuel) - (b.fuel / b.maxFuel));
  const distressed = ships.find(ship => ['distressed', 'stranded', 'out_of_fuel', 'insufficient_fuel'].includes(ship.status));
  const adverse = weather.filter(cell => cell.condition === 'adverse').length;

  if (lower.includes('fuel') || lower.includes('range') || lower.includes('refuel')) {
    const ship = lowFuel[0];
    if (!ship) return 'Backend chat is unavailable, but the live fleet state shows no vessel below 25% fuel reserve. Keep watching fuel-to-destination on ships crossing adverse weather.';
    return `Backend chat is unavailable, but live state shows ${ship.shipId} ${ship.name} is the fuel priority at ${Math.round((ship.fuel / ship.maxFuel) * 100)}% reserve. Check its route fuel estimate before issuing a reroute or assistance task.`;
  }

  if (lower.includes('assist') || lower.includes('distress') || lower.includes('rescue')) {
    if (distressed) return `Backend chat is unavailable, but live state marks ${distressed.shipId} ${distressed.name} as ${distressed.status}. Prioritize crew status, nearest candidate support, and a Command directive.`;
    const alert = critical[0] || activeAlerts[0];
    return alert ? `Backend chat is unavailable, but the leading active alert is ${alert.severity} ${alert.type}${alert.shipId ? ` on ${alert.shipId}` : ''}: ${alert.message}` : 'Backend chat is unavailable. No active distress state is visible in the live fleet state.';
  }

  if (lower.includes('weather')) {
    return adverse ? `Backend chat is unavailable, but live weather shows ${adverse} adverse cell(s). Prioritize low-fuel vessels and route exposure before approving speed changes.` : 'Backend chat is unavailable, but cached live weather is clear.';
  }

  return `Backend chat is unavailable, so this is a live-state fallback: ${ships.length} vessels, ${activeAlerts.length} active alerts, ${critical.length} critical alerts, ${lowFuel.length} low-fuel vessels, and ${adverse} adverse weather cells.`;
}
