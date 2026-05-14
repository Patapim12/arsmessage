import { useEffect, useRef, useState } from 'react';

export function useMediaRecorder({ constraints, mimeType, maxMs = 120000 }) {
  const recorderRef = useRef(null);
  const streamRef = useRef(null);
  const chunksRef = useRef([]);
  const startTimeRef = useRef(0);
  const timerRef = useRef(null);
  const [recording, setRecording] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [stream, setStream] = useState(null);

  const cleanup = () => {
    window.clearInterval(timerRef.current);
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    setStream(null);
    setRecording(false);
    setElapsed(0);
  };

  const start = async () => {
    chunksRef.current = [];
    const mediaStream = await navigator.mediaDevices.getUserMedia(constraints);
    streamRef.current = mediaStream;
    setStream(mediaStream);
    const supported = mimeType && window.MediaRecorder?.isTypeSupported?.(mimeType) ? mimeType : undefined;
    const recorder = new MediaRecorder(mediaStream, supported ? { mimeType: supported } : undefined);
    recorderRef.current = recorder;
    recorder.ondataavailable = (event) => { if (event.data?.size) chunksRef.current.push(event.data); };
    startTimeRef.current = Date.now();
    setRecording(true);
    timerRef.current = window.setInterval(() => setElapsed(Math.floor((Date.now() - startTimeRef.current) / 1000)), 250);
    recorder.start(250);
    window.setTimeout(() => { if (recorderRef.current?.state === 'recording') stop(); }, maxMs);
  };

  const stop = () => new Promise((resolve) => {
    const recorder = recorderRef.current;
    if (!recorder || recorder.state === 'inactive') { cleanup(); resolve(null); return; }
    recorder.onstop = () => {
      const type = recorder.mimeType || mimeType || 'application/octet-stream';
      const blob = new Blob(chunksRef.current, { type });
      const duration = Math.max(1, Math.round((Date.now() - startTimeRef.current) / 1000));
      cleanup();
      resolve({ blob, duration });
    };
    recorder.stop();
  });

  const cancel = () => {
    chunksRef.current = [];
    if (recorderRef.current?.state === 'recording') recorderRef.current.stop();
    cleanup();
  };

  useEffect(() => () => cleanup(), []);

  return { start, stop, cancel, recording, elapsed, stream };
}
