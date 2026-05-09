import { useApp } from '../../contexts/SocketContext';
import { Button } from '../ui/Button';
import { Play } from 'lucide-react';

export function PlaybackBar() {
  const { playbackMode, setPlaybackMode, socket, setPlaybackSnapshot, tick } = useApp();

  const handleScrub = (e: React.ChangeEvent<HTMLInputElement>) => {
    const idx = parseInt(e.target.value);
    setPlaybackMode(true);
    socket.emit('playback:request', { index: idx });
  };

  return (
    <div className="h-10 bg-[#071323]/82 border-t border-white/[0.07] flex items-center px-4 gap-3 shrink-0 backdrop-blur-xl">
      <span className="text-xs font-mono text-[#8892a4] tabular-nums">T-60min</span>
      <input type="range" min={0} max={119} defaultValue={119}
        onChange={handleScrub}
        className="flex-1 h-1 appearance-none bg-[#1e3a5f] rounded cursor-pointer accent-cyan-500" />
      <span className="text-xs font-mono text-[#8892a4] tabular-nums">NOW</span>
      {playbackMode && (
        <Button size="sm" onClick={() => { setPlaybackMode(false); setPlaybackSnapshot(null); }}>
          <Play size={12} className="mr-1" /> LIVE
        </Button>
      )}
      <span className="text-xs font-mono text-cyan-300 tabular-nums">TICK {tick}</span>
    </div>
  );
}
