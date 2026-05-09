// Web Audio API beep for alerts
let audioCtx: AudioContext | null = null;

export function playAlertSound(severity: 'info' | 'warning' | 'critical'): void {
  try {
    if (!audioCtx) audioCtx = new AudioContext();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.connect(gain);
    gain.connect(audioCtx.destination);

    if (severity === 'critical') {
      osc.frequency.value = 880;
      gain.gain.value = 0.3;
      osc.start();
      osc.stop(audioCtx.currentTime + 0.3);
    } else if (severity === 'warning') {
      osc.frequency.value = 660;
      gain.gain.value = 0.2;
      osc.start();
      osc.stop(audioCtx.currentTime + 0.2);
    } else {
      osc.frequency.value = 440;
      gain.gain.value = 0.1;
      osc.start();
      osc.stop(audioCtx.currentTime + 0.15);
    }
  } catch { /* audio not available */ }
}
