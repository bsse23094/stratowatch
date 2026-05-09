import { useMemo, useState } from 'react';

export function useSpeechToText(onResult: (text: string) => void) {
  const [listening, setListening] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const supported = useMemo(() => {
    if (typeof window === 'undefined') return false;
    return Boolean((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition);
  }, []);

  const start = () => {
    if (!supported) {
      setError('Voice input unavailable in this browser. Please type distress manually.');
      return;
    }
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    const recognition = new SpeechRecognition();
    recognition.lang = 'en-US';
    recognition.interimResults = false;
    recognition.continuous = false;
    recognition.onstart = () => {
      setError(null);
      setListening(true);
    };
    recognition.onerror = () => {
      setError('Voice input failed. Please try again or type manually.');
      setListening(false);
    };
    recognition.onend = () => setListening(false);
    recognition.onresult = (event: any) => {
      const text = Array.from(event.results)
        .map((result: any) => result[0]?.transcript)
        .filter(Boolean)
        .join(' ');
      if (text) onResult(text);
    };
    recognition.start();
  };

  return { supported, listening, error, start };
}
