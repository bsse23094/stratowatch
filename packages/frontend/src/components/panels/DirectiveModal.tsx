import { useState } from 'react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { useApp } from '../../contexts/SocketContext';

export function DirectiveModal({ shipId, shipName, onClose }: {
  shipId: string; shipName: string; onClose: () => void;
}) {
  const { socket } = useApp();
  const [type, setType] = useState<string>('REROUTE');
  const [destination, setDestination] = useState('');
  const [message, setMessage] = useState('');

  const ports = ['KWT-1', 'BUS-1', 'DMM-1', 'BAH-1', 'DOH-1', 'AUH-1', 'DXB-1', 'BND-1', 'SOH-1', 'MCT-1'];

  const handleSubmit = () => {
    socket.emit('command:issue_directive', {
      shipId,
      type,
      newDestination: type === 'REROUTE' ? destination : undefined,
      message,
    });
    onClose();
  };

  return (
    <Modal open={true} onClose={onClose} title={`Issue Directive → ${shipId} ${shipName}`}>
      <div className="space-y-4">
        <div>
          <label className="text-xs text-[#8892a4] block mb-1">Type</label>
          <div className="flex gap-2">
            {['REROUTE', 'HOLD', 'RESUME'].map(t => (
              <button
                key={t}
                onClick={() => setType(t)}
                className={`px-3 py-1.5 text-xs rounded border ${
                  type === t ? 'border-cyan-500 bg-cyan-500/10 text-cyan-400' : 'border-[#1e3a5f] text-[#8892a4]'
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        {type === 'REROUTE' && (
          <div>
            <label className="text-xs text-[#8892a4] block mb-1">New Destination</label>
            <select
              value={destination}
              onChange={e => setDestination(e.target.value)}
              className="w-full bg-[#0a1628] border border-[#1e3a5f] text-white text-sm px-3 py-2 rounded focus:outline-none focus:border-cyan-500"
            >
              <option value="">Select port...</option>
              {ports.map(p => <option key={p} value={p}>{p}</option>)}
            </select>
          </div>
        )}

        <div>
          <label className="text-xs text-[#8892a4] block mb-1">Message (optional)</label>
          <input
            value={message}
            onChange={e => setMessage(e.target.value)}
            placeholder="Reason for directive..."
            className="w-full bg-[#0a1628] border border-[#1e3a5f] text-white text-sm px-3 py-2 rounded focus:outline-none focus:border-cyan-500"
          />
        </div>

        <div className="flex gap-2 justify-end">
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button onClick={handleSubmit} disabled={type === 'REROUTE' && !destination}>Send Directive</Button>
        </div>
      </div>
    </Modal>
  );
}
