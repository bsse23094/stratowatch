import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { AlertTriangle, GripHorizontal, Loader2 } from 'lucide-react';
import { api } from '../../lib/api';
import type { VoiceAssistantContext } from '../../types';

const ELEVENLABS_SCRIPT_ID = 'elevenlabs-convai-widget-script';
const ELEVENLABS_SCRIPT_SRC = 'https://unpkg.com/@elevenlabs/convai-widget-embed';
const KAI_AGENT_ID = 'agent_1301kr642ybefbaahrfyn2cd5yzc';
const KAI_POSITION_KEY = 'stratowatch-kai-position';

type KaiPosition = { left: number; bottom: number };

let widgetScriptPromise: Promise<void> | null = null;

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function defaultKaiPosition(): KaiPosition {
  const viewportWidth = window.innerWidth;
  const isCompact = viewportWidth <= 900;
  return { left: isCompact ? 16 : 24, bottom: isCompact ? 16 : 18 };
}

function getWidgetWidth() {
  return Math.max(240, Math.min(window.innerWidth <= 900 ? 292 : 330, window.innerWidth - 32));
}

function sanitizeKaiPosition(position: KaiPosition): KaiPosition {
  const width = getWidgetWidth();
  const estimatedHeight = window.innerWidth <= 900 ? 150 : 170;
  return {
    left: clamp(position.left, 8, Math.max(8, window.innerWidth - width - 8)),
    bottom: clamp(position.bottom, 8, Math.max(8, window.innerHeight - estimatedHeight - 8)),
  };
}

function readSavedPosition(): KaiPosition {
  if (typeof window === 'undefined') return { left: 24, bottom: 18 };
  try {
    const parsed = JSON.parse(window.localStorage.getItem(KAI_POSITION_KEY) || '');
    if (typeof parsed?.left === 'number' && typeof parsed?.bottom === 'number') {
      return sanitizeKaiPosition(parsed);
    }
  } catch {
    // Use default position when storage is empty or malformed.
  }
  return sanitizeKaiPosition(defaultKaiPosition());
}

function saveKaiPosition(position: KaiPosition) {
  window.localStorage.setItem(KAI_POSITION_KEY, JSON.stringify(position));
}

function pinElevenLabsWidget(getPosition: () => KaiPosition) {
  if (typeof document === 'undefined') return () => {};

  const apply = () => {
    const viewportWidth = window.innerWidth;
    const isCompact = viewportWidth <= 900;
    const width = getWidgetWidth();
    const position = sanitizeKaiPosition(getPosition());
    const scale = isCompact ? 0.88 : 0.94;

    const candidates = Array.from(document.querySelectorAll<HTMLElement>(
      'elevenlabs-convai, [id*="elevenlabs" i], [class*="elevenlabs" i], [id*="convai" i], [class*="convai" i]'
    ));

    for (const element of candidates) {
      if (element.tagName === 'SCRIPT' || element.tagName === 'STYLE') continue;
      if (element.closest('.kai-voice') && element.tagName !== 'ELEVENLABS-CONVAI') continue;

      const style = window.getComputedStyle(element);
      const looksLikeWidgetShell = element.tagName === 'ELEVENLABS-CONVAI' || style.position === 'fixed' || style.position === 'absolute';
      if (!looksLikeWidgetShell) continue;

      element.style.setProperty('right', 'auto', 'important');
      element.style.setProperty('left', `${position.left}px`, 'important');
      element.style.setProperty('bottom', `${position.bottom}px`, 'important');
      element.style.setProperty('z-index', '620', 'important');
      element.style.setProperty('width', `${width}px`, 'important');
      element.style.setProperty('max-width', `${width}px`, 'important');
      element.style.setProperty('transform', `scale(${scale})`, 'important');
      element.style.setProperty('transform-origin', 'bottom left', 'important');
    }
  };

  apply();
  const observer = new MutationObserver(apply);
  observer.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['style', 'class'] });
  const interval = window.setInterval(apply, 1000);
  window.addEventListener('resize', apply);

  return () => {
    observer.disconnect();
    window.clearInterval(interval);
    window.removeEventListener('resize', apply);
  };
}

function loadElevenLabsWidget(): Promise<void> {
  if (typeof window === 'undefined') return Promise.resolve();
  if (widgetScriptPromise) return widgetScriptPromise;

  const existing = document.getElementById(ELEVENLABS_SCRIPT_ID) as HTMLScriptElement | null;
  if (existing) {
    widgetScriptPromise = existing.dataset.loaded === 'true'
      ? Promise.resolve()
      : new Promise((resolve, reject) => {
        existing.addEventListener('load', () => resolve(), { once: true });
        existing.addEventListener('error', () => reject(new Error('ElevenLabs widget failed to load')), { once: true });
      });
    return widgetScriptPromise;
  }

  widgetScriptPromise = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.id = ELEVENLABS_SCRIPT_ID;
    script.src = ELEVENLABS_SCRIPT_SRC;
    script.async = true;
    script.type = 'text/javascript';
    script.addEventListener('load', () => {
      script.dataset.loaded = 'true';
      resolve();
    }, { once: true });
    script.addEventListener('error', () => reject(new Error('ElevenLabs widget failed to load')), { once: true });
    document.body.appendChild(script);
  });

  return widgetScriptPromise;
}

/**
 * Play a subtle audio alert for new critical incidents
 */
function playAlertTone() {
  try {
    const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();

    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);

    // Critical alert tone: 800 Hz for 200ms
    oscillator.frequency.value = 800;
    gainNode.gain.setValueAtTime(0.1, audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.2);

    oscillator.start(audioContext.currentTime);
    oscillator.stop(audioContext.currentTime + 0.2);
  } catch {
    // AudioContext not available or blocked
  }
}

export function KaiVoiceAssistant() {
  const [scriptReady, setScriptReady] = useState(false);
  const [scriptError, setScriptError] = useState('');
  const [newIncidentAlert, setNewIncidentAlert] = useState(false);
  const [position, setPosition] = useState<KaiPosition>(() => (
    typeof window === 'undefined' ? { left: 24, bottom: 18 } : readSavedPosition()
  ));
  const prevCriticalCountRef = useRef<number>(0);
  const positionRef = useRef(position);
  const dragRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    startLeft: number;
    startBottom: number;
  } | null>(null);

  useEffect(() => {
    positionRef.current = position;
  }, [position]);

  const refreshContext = async () => {
    try {
      const data = await api.aiContext() as VoiceAssistantContext;
      
      // Detect new critical incidents
      const currentCriticalCount = data.fleetStatus.criticalAlerts;
      if (prevCriticalCountRef.current > 0 && currentCriticalCount > prevCriticalCountRef.current) {
        // New critical incident detected
        playAlertTone();
        setNewIncidentAlert(true);
        setTimeout(() => setNewIncidentAlert(false), 3000);
      }
      prevCriticalCountRef.current = currentCriticalCount;
    } catch {
      // Context polling is only used for subtle local alert cues.
    }
  };

  useEffect(() => {
    let mounted = true;
    loadElevenLabsWidget()
      .then(() => { if (mounted) setScriptReady(true); })
      .catch(error => { if (mounted) setScriptError(error instanceof Error ? error.message : 'Voice widget failed to load'); });
    return () => { mounted = false; };
  }, []);

  useEffect(() => pinElevenLabsWidget(() => positionRef.current), []);

  useEffect(() => {
    const handleResize = () => setPosition(current => {
      const next = sanitizeKaiPosition(current);
      positionRef.current = next;
      saveKaiPosition(next);
      return next;
    });
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    refreshContext();
    const interval = window.setInterval(refreshContext, 15000);
    return () => window.clearInterval(interval);
  }, []);

  const startDrag = (event: PointerEvent<HTMLElement>) => {
    const target = event.target as HTMLElement;
    if (target.closest('button, a, input, textarea, select, elevenlabs-convai')) return;

    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      startLeft: positionRef.current.left,
      startBottom: positionRef.current.bottom,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const moveDrag = (event: PointerEvent<HTMLElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;

    const next = sanitizeKaiPosition({
      left: drag.startLeft + event.clientX - drag.startX,
      bottom: drag.startBottom - (event.clientY - drag.startY),
    });
    positionRef.current = next;
    setPosition(next);
  };

  const endDrag = (event: PointerEvent<HTMLElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    dragRef.current = null;
    saveKaiPosition(positionRef.current);
    try {
      event.currentTarget.releasePointerCapture(event.pointerId);
    } catch {
      // Pointer capture may already be released by the browser.
    }
  };

  return (
    <aside
      className={`kai-voice ${newIncidentAlert ? 'kai-voice--pulse-alert' : ''}`}
      style={{
        left: position.left,
        bottom: position.bottom,
        width: getWidgetWidth(),
      }}
      onPointerDown={startDrag}
      onPointerMove={moveDrag}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      title="Drag Kai voice assistant"
    >
      <div className="kai-voice__drag-handle" aria-label="Drag Kai voice assistant">
        <GripHorizontal size={15} />
        <span>Move Kai</span>
      </div>

      {newIncidentAlert && (
        <div className="kai-voice__new-alert">
          <AlertTriangle size={13} />
          <span>New critical incident detected</span>
        </div>
      )}

      {scriptError && <p className="kai-voice__error">{scriptError}</p>}

      <div className="kai-voice__widget">
        {!scriptReady && !scriptError && (
          <div className="kai-voice__loading">
            <Loader2 size={18} className="animate-spin" />
            <span>Loading ElevenLabs voice channel</span>
          </div>
        )}
        <elevenlabs-convai agent-id={KAI_AGENT_ID}></elevenlabs-convai>
      </div>
    </aside>
  );
}
