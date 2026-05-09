import { useState } from 'react';
import { Send } from 'lucide-react';
import { api } from '../../lib/api';
import { Button } from '../ui/Button';

const statuses = [
  { value: 'all_clear', label: 'All clear' },
  { value: 'monitoring_risk', label: 'Monitoring risk' },
  { value: 'need_command_review', label: 'Need review' },
  { value: 'distress_active', label: 'Distress active' },
  { value: 'assistance_required', label: 'Assistance required' },
];

export function CaptainStatusBeacon({ shipId }: { shipId: string }) {
  const [status, setStatus] = useState('all_clear');
  const [note, setNote] = useState('');

  const send = async () => {
    await api.captainStatus({ shipId, status, note });
    setNote('');
  };

  return (
    <div className="captain-beacon">
      <div className="captain-section-title">Status Beacon</div>
      <div className="captain-beacon-row">
        <select value={status} onChange={e => setStatus(e.target.value)}>
          {statuses.map(item => <option key={item.value} value={item.value}>{item.label}</option>)}
        </select>
        <Button size="sm" onClick={send}><Send size={13} /> Send</Button>
      </div>
      <input value={note} onChange={e => setNote(e.target.value)} placeholder="Optional command note" />
    </div>
  );
}
