import { Pause, Play, Volume2, VolumeX } from 'lucide-react';
import { useRef, useState } from 'react';
import { fileUrl } from '../api/client.js';

export default function VideoCircleMessage({ attachment }) {
  const ref = useRef(null);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const togglePlay = () => {
    if (playing) ref.current.pause(); else ref.current.play();
    setPlaying(!playing);
  };
  const toggleMute = () => {
    ref.current.muted = !muted;
    setMuted(!muted);
  };
  return (
    <div className="video-circle-wrap">
      <video ref={ref} className="video-circle" src={fileUrl(attachment.url)} playsInline onEnded={() => setPlaying(false)} />
      <button className="circle-play" onClick={togglePlay}>{playing ? <Pause size={18} /> : <Play size={18} />}</button>
      <button className="circle-audio" onClick={toggleMute}>{muted ? <VolumeX size={16} /> : <Volume2 size={16} />}</button>
      {attachment.duration ? <span className="circle-duration">{Math.round(attachment.duration)}s</span> : null}
    </div>
  );
}
