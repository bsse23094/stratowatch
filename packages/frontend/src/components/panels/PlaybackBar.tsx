import { useApp } from '../../contexts/SocketContext';
import { Button } from '../ui/Button';
import { Radio, Play } from 'lucide-react';

export function PlaybackBar() {
  const { playbackMode, setPlaybackMode, socket, setPlaybackSnapshot, tick } = useApp();

  const handleScrub = (e: React.ChangeEvent<HTMLInputElement>) => {
    const idx = parseInt(e.target.value);
    setPlaybackMode(true);
    socket.emit('playback:request', { index: idx });
  };

  return (
    <div className="playback-overlay">
      <div className="playback-title">
        <span>PLAYBACK</span>
        <b><Radio size={10} /> LIVE FEED</b>
      </div>
      <span className="playback-label">T-60 min</span>
      <input type="range" min={0} max={119} defaultValue={119}
        onChange={handleScrub}
        className="playback-slider" />
      <div className="playback-marks">
        <span>-45m</span>
        <span>-30m</span>
        <span>-15m</span>
        <span>NOW</span>
      </div>
      {playbackMode && (
        <Button size="sm" className="shrink-0" onClick={() => { setPlaybackMode(false); setPlaybackSnapshot(null); }}>
          <Play size={12} className="mr-1" /> LIVE
        </Button>
      )}
      <span className="playback-tick">TICK {tick}</span>
      <button type="button" className="live-button" onClick={() => { setPlaybackMode(false); setPlaybackSnapshot(null); }}>
        LIVE
      </button>
      <div className="map-legend">
        <span><i className="legend-vessel" />Vessel</span>
        <span><i className="legend-selected" />Selected</span>
        <span><i className="legend-port" />Port</span>
        <span><i className="legend-route" />Route</span>
        <span><i className="legend-zone" />Restricted Zone</span>
      </div>
    </div>
  );
}
