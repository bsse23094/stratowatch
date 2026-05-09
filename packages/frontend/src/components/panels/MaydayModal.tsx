import { useState } from 'react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { api } from '../../lib/api';
import type { MaydayEmergencyType } from '../../types';
import { AlertTriangle, Siren } from 'lucide-react';

const emergencyTypes: Array<{ id: MaydayEmergencyType; label: string; hint: string }> = [
  { id: 'fire', label: 'Fire', hint: 'Fire, smoke, explosion risk' },
  { id: 'engine_failure', label: 'Engine failure', hint: 'Loss of propulsion' },
  { id: 'medical', label: 'Medical', hint: 'Injuries or evacuation' },
  { id: 'fuel_leak', label: 'Fuel leak', hint: 'Pollution or ignition risk' },
  { id: 'security', label: 'Security threat', hint: 'Hostile or suspicious activity' },
  { id: 'collision', label: 'Collision risk', hint: 'Impact or close quarters' },
  { id: 'flooding', label: 'Sinking / flooding', hint: 'Water ingress' },
  { id: 'other', label: 'Other', hint: 'Unclassified emergency' },
];

export function MaydayModal({ shipId, shipName, onClose }: { shipId: string; shipName: string; onClose: () => void }) {
  const [emergencyType, setEmergencyType] = useState<MaydayEmergencyType>('fire');
  const [message, setMessage] = useState('Engine room fire, 2 crew injured, fuel line ruptured, requesting immediate medical and escort assistance.');
  const [injuries, setInjuries] = useState(2);
  const [casualties, setCasualties] = useState(0);
  const [fuelLeak, setFuelLeak] = useState(true);
  const [shipCanMove, setShipCanMove] = useState(false);
  const [assistanceNeeded, setAssistanceNeeded] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const submit = async () => {
    setLoading(true);
    setError('');
    try {
      await api.mayday({
        shipId,
        emergencyType,
        message,
        structured: { injuries, casualties, fuelLeak, shipCanMove, assistanceNeeded },
      });
      onClose();
    } catch (err) {
      const detail = err instanceof Error ? err.message : 'unknown error';
      setError(`Mayday Protocol could not be activated. ${detail}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal open={true} onClose={onClose} title="MAYDAY PROTOCOL">
      <div className="mayday-modal">
        <section className="mayday-brief">
          <Siren size={22} />
          <div>
            <span>AI Rescue Orchestrator</span>
            <strong>{shipId} {shipName}</strong>
            <p>Activate command-wide rescue coordination for this vessel.</p>
          </div>
        </section>

        <div className="mayday-type-grid">
          {emergencyTypes.map(item => (
            <button key={item.id} type="button" className={emergencyType === item.id ? 'active' : ''} onClick={() => setEmergencyType(item.id)}>
              <strong>{item.label}</strong>
              <span>{item.hint}</span>
            </button>
          ))}
        </div>

        <label className="mayday-field">
          <span>Distress Details</span>
          <textarea value={message} onChange={event => setMessage(event.target.value)} rows={5} />
        </label>

        <div className="mayday-structured">
          <label>Injuries <input type="number" min={0} value={injuries} onChange={event => setInjuries(Number(event.target.value))} /></label>
          <label>Casualties <input type="number" min={0} value={casualties} onChange={event => setCasualties(Number(event.target.value))} /></label>
          <label><input type="checkbox" checked={fuelLeak} onChange={event => setFuelLeak(event.target.checked)} /> Fuel leak</label>
          <label><input type="checkbox" checked={shipCanMove} onChange={event => setShipCanMove(event.target.checked)} /> Ship can move</label>
          <label><input type="checkbox" checked={assistanceNeeded} onChange={event => setAssistanceNeeded(event.target.checked)} /> Assistance needed</label>
        </div>

        {error && <div className="mayday-error"><AlertTriangle size={14} /> {error}</div>}
        <div className="mayday-footer">
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button variant="danger" onClick={submit} disabled={loading || !message.trim()}>
            <Siren size={14} /> {loading ? 'Activating...' : 'Activate Mayday Protocol'}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
