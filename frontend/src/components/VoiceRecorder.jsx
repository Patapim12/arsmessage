import { Mic, Send, Trash2 } from 'lucide-react';
import { useMediaRecorder } from '../hooks/useMediaRecorder.js';
import Button from './Button.jsx';

function fakeWaveform() {
  return JSON.stringify(Array.from({ length: 34 }, (_, i) => ((i * 19) % 26) + 8));
}

export default function VoiceRecorder({ onVoice, disabled = false, onError }) {
  const { start, stop, cancel, recording, elapsed } = useMediaRecorder({ constraints: { audio: true }, mimeType: 'audio/webm', maxMs: 180000 });

  const begin = async () => {
    try {
      if (!window.isSecureContext) {
        throw new Error('Голосовые и кружки работают только на localhost или HTTPS. Открой http://localhost:5173 на этом ПК или включи HTTPS для LAN.');
      }
      await start();
    } catch (err) {
      onError?.(err.message || 'Could not start voice recorder');
    }
  };

  const send = async () => {
    try {
      const result = await stop();
      if (result?.blob?.size) onVoice(result.blob, { duration: result.duration, waveform: fakeWaveform() });
      else onError?.('Пустое голосовое не отправлено.');
    } catch (err) {
      onError?.(err.message || 'Could not send voice message');
    }
  };

  if (recording) {
    return (
      <div className="recorder-chip recording">
        <span className="rec-dot" /> {elapsed}s
        <Button variant="ghost" size="icon" onClick={cancel} title="Cancel"><Trash2 size={16} /></Button>
        <Button variant="primary" size="icon" onClick={send} title="Send voice"><Send size={16} /></Button>
      </div>
    );
  }
  return <Button variant="ghost" size="icon" onClick={begin} disabled={disabled} title="Record voice"><Mic size={18} /></Button>;
}
