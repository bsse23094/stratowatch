import { Siren } from 'lucide-react';

export function MaydayButton({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" className="mayday-button" onClick={onClick}>
      <Siren size={18} />
      <span>MAYDAY</span>
      <small>AI Rescue Orchestrator</small>
    </button>
  );
}
