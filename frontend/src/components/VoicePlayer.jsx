import { Pause, Play } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { fileUrl } from '../api/client.js';
import Button from './Button.jsx';

export default function VoicePlayer({ attachment }) {
  const audioRef = useRef(null);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [speed, setSpeed] = useState(1);
  const bars = useMemo(() => {
    try { return JSON.parse(attachment.waveform || '[]'); } catch { return []; }
  }, [attachment.waveform]);
  const waveform = bars.length ? bars : Array.from({ length: 32 }, (_, i) => 9 + ((i * 17) % 28));

  useEffect(() => {
    const audio = audioRef.current;
    const update = () => setProgress(audio.duration ? audio.currentTime / audio.duration : 0);
    const end = () => setPlaying(false);
    audio.addEventListener('timeupdate', update);
    audio.addEventListener('ended', end);
    return () => { audio.removeEventListener('timeupdate', update); audio.removeEventListener('ended', end); };
  }, []);

  const toggle = () => {
    if (playing) audioRef.current.pause(); else audioRef.current.play();
    setPlaying(!playing);
  };

  const seek = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const pct = (e.clientX - rect.left) / rect.width;
    audioRef.current.currentTime = pct * (audioRef.current.duration || 0);
  };

  return (
    <div className="voice-player">
      <audio ref={audioRef} src={fileUrl(attachment.url)} preload="metadata" />
      <Button variant="soft" size="icon" onClick={toggle}>{playing ? <Pause size={17} /> : <Play size={17} />}</Button>
      <div className="waveform" onClick={seek} title="Seek voice message">
        {waveform.map((h, i) => <span key={i} style={{ height: `${h}px`, opacity: i / waveform.length <= progress ? 1 : 0.35 }} />)}
      </div>
      <select value={speed} onChange={(e) => { const value = Number(e.target.value); setSpeed(value); audioRef.current.playbackRate = value; }}>
        <option value="0.5">0.5x</option><option value="1">1x</option><option value="1.5">1.5x</option><option value="2">2x</option>
      </select>
    </div>
  );
}
