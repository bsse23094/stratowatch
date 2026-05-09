import { useMemo, useState } from 'react';
import { Mic, WandSparkles } from 'lucide-react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { useApp } from '../../contexts/SocketContext';
import { useSpeechToText } from '../../hooks/useSpeechToText';

const categories = ['Engine failure', 'Fire / explosion', 'Medical emergency', 'Fuel leak', 'Navigation failure', 'Security threat / piracy', 'Cargo instability', 'Weather damage', 'Other'];
const severities = ['Low', 'Medium', 'High', 'Critical'];

export function DistressWizard({ shipId, shipName, onClose }: { shipId: string; shipName: string; onClose: () => void }) {
  const { socket } = useApp();
  const [category, setCategory] = useState(categories[0]);
  const [severity, setSeverity] = useState('High');
  const [message, setMessage] = useState('');
  const [injuries, setInjuries] = useState(0);
  const [casualties, setCasualties] = useState(0);
  const [assistanceNeeded, setAssistanceNeeded] = useState(true);
  const [shipCanMove, setShipCanMove] = useState(true);
  const [fuelLeak, setFuelLeak] = useState(false);
  const speech = useSpeechToText(text => setMessage(prev => `${prev}${prev ? ' ' : ''}${text}`));

  const generated = useMemo(() => (
    `${category}. Captain severity: ${severity}. Injuries: ${injuries}. Casualties: ${casualties}. ` +
    `Fuel leak: ${fuelLeak ? 'yes' : 'no'}. Ship can move: ${shipCanMove ? 'yes' : 'no'}. ` +
    `Assistance needed: ${assistanceNeeded ? 'yes' : 'no'}. ${message}`
  ).trim(), [category, severity, injuries, casualties, fuelLeak, shipCanMove, assistanceNeeded, message]);

  const submit = () => {
    socket.emit('captain:distress', {
      shipId,
      category,
      captainSeverity: severity.toLowerCase(),
      message: generated,
      injuries,
      casualties,
      assistanceNeeded,
      shipCanMove,
      fuelLeak,
      timestamp: Date.now(),
    });
    onClose();
  };

  return (
    <Modal open onClose={onClose} title={`Distress Wizard - ${shipId} ${shipName}`}>
      <div className="distress-wizard flex flex-col gap-4 mt-2">
        <div className="wizard-grid">
          {categories.map(item => <button key={item} className={category === item ? 'active' : ''} onClick={() => setCategory(item)}>{item}</button>)}
        </div>
        <div className="wizard-severity">
          {severities.map(item => <button key={item} className={severity === item ? 'active' : ''} onClick={() => setSeverity(item)}>{item}</button>)}
        </div>
        <div className="wizard-fields">
          <label>Injuries <input type="number" min={0} value={injuries} onChange={e => setInjuries(Number(e.target.value))} /></label>
          <label>Casualties <input type="number" min={0} value={casualties} onChange={e => setCasualties(Number(e.target.value))} /></label>
        </div>
        <div className="wizard-toggles flex gap-4 text-sm" style={{ color: 'var(--text-muted)' }}>
          <label><input type="checkbox" checked={fuelLeak} onChange={e => setFuelLeak(e.target.checked)} /> Fuel leak</label>
          <label><input type="checkbox" checked={shipCanMove} onChange={e => setShipCanMove(e.target.checked)} /> Ship moving</label>
          <label><input type="checkbox" checked={assistanceNeeded} onChange={e => setAssistanceNeeded(e.target.checked)} /> Assistance needed</label>
        </div>
        <textarea value={message} onChange={e => setMessage(e.target.value)} rows={4} placeholder="Add details or use voice input..." />
        {speech.error && <p className="captain-empty">{speech.error}</p>}
        <div className="captain-action-row justify-between">
          <Button variant="outline" onClick={speech.start}><Mic size={13} /> {speech.listening ? 'Listening' : 'Speak Distress'}</Button>
          <Button variant="ghost" onClick={() => setMessage(generated)}><WandSparkles size={13} /> Generate message</Button>
          <Button variant="danger" onClick={submit}>Send & Analyze</Button>
        </div>
      </div>
    </Modal>
  );
}
