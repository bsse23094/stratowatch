import { useState } from 'react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { api } from '../../lib/api';
import { Anchor, MapPin, PauseCircle, PlayCircle, Radio, Route, Send, ShieldCheck } from 'lucide-react';

export function DirectiveModal({ shipId, shipName, onClose }: {
  shipId: string; shipName: string; onClose: () => void;
}) {
  const [type, setType] = useState<string>('REROUTE');
  const [destination, setDestination] = useState('');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const ports = ['KWT-1', 'BUS-1', 'DMM-1', 'BAH-1', 'DOH-1', 'AUH-1', 'DXB-1', 'BND-1', 'SOH-1', 'MCT-1'];

  const handleSubmit = async () => {
    setSending(true);
    setError(null);
    try {
      await api.createDirective({
        shipId,
        type,
        newDestination: type === 'REROUTE' ? destination : undefined,
        message,
      });
      onClose();
    } catch (err) {
      setError('Directive could not be sent. Check backend connection and try again.');
    } finally {
      setSending(false);
    }
  };

  const directiveOptions = [
    { id: 'REROUTE', label: 'Reroute', icon: Route, hint: 'Assign a safer destination or alternate port.' },
    { id: 'HOLD', label: 'Hold', icon: PauseCircle, hint: 'Pause movement while command reassesses risk.' },
    { id: 'RESUME', label: 'Resume', icon: PlayCircle, hint: 'Clear the vessel to continue current transit.' },
  ];

  return (
    <Modal open={true} onClose={onClose} title="Issue Command Directive">
      <div className="directive-modal">
        <section className="directive-brief">
          <div>
            <span>Target Vessel</span>
            <strong>{shipId} {shipName}</strong>
          </div>
          <b><Radio size={14} /> Command channel</b>
        </section>

        <section className="directive-section">
          <div className="directive-section__heading">
            <span>Directive Type</span>
            <small>Select the action the captain will receive.</small>
          </div>
          <div className="directive-type-grid">
            {directiveOptions.map(option => {
              const Icon = option.icon;
              return (
              <button
                key={option.id}
                type="button"
                onClick={() => setType(option.id)}
                className={type === option.id ? 'active' : ''}
              >
                <Icon size={18} />
                <strong>{option.label}</strong>
                <span>{option.hint}</span>
              </button>
              );
            })}
          </div>
        </section>

        {type === 'REROUTE' && (
          <section className="directive-section">
            <div className="directive-section__heading">
              <span>New Destination</span>
              <small>Choose the port this vessel should route toward.</small>
            </div>
            <label className="directive-field">
              <MapPin size={16} />
            <select
              value={destination}
              onChange={e => setDestination(e.target.value)}
            >
              <option value="">Select port...</option>
                {ports.map(p => <option key={p} value={p}>{p}</option>)}
            </select>
            </label>
            <div className="directive-port-strip">
              {ports.slice(0, 5).map(p => (
                <button key={p} type="button" className={destination === p ? 'active' : ''} onClick={() => setDestination(p)}>
                  <Anchor size={13} />
                  {p}
                </button>
              ))}
            </div>
          </section>
        )}

        <section className="directive-section">
          <div className="directive-section__heading">
            <span>Command Message</span>
            <small>Keep it short and operational.</small>
          </div>
          <label className="directive-field directive-field--textarea">
            <ShieldCheck size={16} />
            <textarea
            value={message}
            onChange={e => setMessage(e.target.value)}
              placeholder={type === 'REROUTE' ? 'Reroute due to risk, weather, fuel, or restricted zone exposure...' : 'Add operational context for the captain...'}
              rows={4}
          />
          </label>
        </section>

        <div className="directive-modal__footer">
          {error && <span>{error}</span>}
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button onClick={handleSubmit} disabled={sending || (type === 'REROUTE' && !destination)}>
            <Send size={14} />
            {sending ? 'Sending...' : 'Send Directive'}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
