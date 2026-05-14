import { Camera, Send, Trash2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useMediaRecorder } from '../hooks/useMediaRecorder.js';
import Button from './Button.jsx';
import Modal from './Modal.jsx';

export default function VideoCircleRecorder({ onVideo, disabled = false, onError }) {
  const [open, setOpen] = useState(false);
  const previewRef = useRef(null);
  const { start, stop, cancel, recording, elapsed, stream } = useMediaRecorder({
    constraints: { video: { width: 480, height: 480 }, audio: true },
    mimeType: 'video/webm',
    maxMs: 60000
  });

  useEffect(() => {
    if (previewRef.current && stream) previewRef.current.srcObject = stream;
  }, [stream]);

  const begin = async () => {
    try {
      if (!window.isSecureContext) {
        throw new Error('Кружки с камерой работают только на localhost или HTTPS. Открой http://localhost:5173 на этом ПК или включи HTTPS для LAN.');
      }
      if (!navigator.mediaDevices?.getUserMedia) throw new Error('Camera recording is not supported in this browser');
      setOpen(true);
      await start();
    } catch (err) {
      setOpen(false);
      onError?.(err.message || 'Could not start video circle recorder');
    }
  };

  const send = async () => {
    try {
      const result = await stop();
      setOpen(false);
      if (result?.blob?.size) onVideo(result.blob, { duration: result.duration });
      else onError?.('Пустой кружок не отправлен. Запишите хотя бы 1 секунду видео.');
    } catch (err) {
      setOpen(false);
      onError?.(err.message || 'Could not send video circle');
    }
  };

  const close = () => {
    cancel();
    setOpen(false);
  };

  return (
    <>
      <Button variant="ghost" size="icon" onClick={begin} disabled={disabled} title="Record video note"><Camera size={18} /></Button>
      <Modal open={open} title="Ars circle video" onClose={close}>
        <div className="video-recorder">
          <video ref={previewRef} autoPlay muted playsInline className="video-circle preview" />
          <p>{recording ? `Recording ${elapsed}s` : 'Camera ready'}</p>
          <div className="row gap">
            <Button variant="danger" onClick={close}><Trash2 size={16} /> Cancel</Button>
            <Button variant="primary" onClick={send}><Send size={16} /> Send circle</Button>
          </div>
        </div>
      </Modal>
    </>
  );
}
