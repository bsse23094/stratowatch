import { useState } from 'react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { useApp } from '../../contexts/SocketContext';

export function DistressModal({ shipId, shipName, onClose }: {
  shipId: string; shipName: string; onClose: () => void;
}) {
  const { socket } = useApp();
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);

  const handleSubmit = () => {
    if (!message.trim()) return;
    setSending(true);
    socket.emit('captain:distress', { shipId, message: message.trim() });
    setTimeout(() => {
      setSending(false);
      onClose();
    }, 2000);
  };

  return (
    <Modal open={true} onClose={onClose} title={`🆘 ESCALATE DISTRESS — ${shipId} ${shipName}`}>
      <div className="space-y-4">
        <p className="text-xs text-[#8892a4]">Describe the situation in your own words. AI will analyze and create structured alert.</p>
        <textarea
          value={message}
          onChange={e => setMessage(e.target.value)}
          placeholder="Engine room fire, 2 crew injured, fuel line ruptured..."
          rows={4}
          className="w-full bg-[#0a1628] border border-[#1e3a5f] text-white text-sm px-3 py-2 rounded focus:outline-none focus:border-cyan-500 resize-none"
        />
        <div className="flex gap-2 justify-end">
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button variant="danger" onClick={handleSubmit} disabled={!message.trim() || sending}>
            {sending ? '🤖 Analyzing...' : '🆘 Send & Analyze'}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
