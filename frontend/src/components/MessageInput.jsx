import { Paperclip, Send, Smile, X } from 'lucide-react';
import { useRef, useState } from 'react';
import { uploadApi } from '../api/uploads.js';
import { useLanguage } from '../context/LanguageContext.jsx';
import Button from './Button.jsx';
import VoiceRecorder from './VoiceRecorder.jsx';
import VideoCircleRecorder from './VideoCircleRecorder.jsx';

const emojis = ['\u{1F600}', '\u{1F602}', '\u{1F60D}', '\u{1F44D}', '\u{2764}\u{FE0F}', '\u{1F525}', '\u{1F389}', '\u{1F44F}', '\u{1F914}', '\u{1F622}'];

function endpointFor(file) {
  if (file.type.startsWith('image/') || file.type.startsWith('video/') || file.type.startsWith('audio/')) return 'media';
  return 'document';
}

export default function MessageInput({ disabled, onSend, onTyping, replyTo, onCancelReply, onError }) {
  const { t } = useLanguage();
  const [text, setText] = useState('');
  const [emojiOpen, setEmojiOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef(null);
  const typingTimer = useRef(null);

  const emitTyping = () => {
    onTyping?.(true);
    window.clearTimeout(typingTimer.current);
    typingTimer.current = window.setTimeout(() => onTyping?.(false), 1000);
  };

  const sendText = () => {
    const value = text.trim();
    if (!value) return;
    onSend({ type: 'TEXT', content: value, attachments: [], replyToId: replyTo?.id });
    setText('');
    onCancelReply?.();
    onTyping?.(false);
  };

  const uploadFiles = async (files) => {
    if (!files?.length) return;
    setUploading(true);
    try {
      for (const file of files) {
        const target = endpointFor(file);
        const attachment = target === 'document' ? await uploadApi.document(file) : await uploadApi.media(file);
        onSend({ type: attachment.type, content: '', attachments: [attachment], replyToId: replyTo?.id });
      }
      onCancelReply?.();
    } catch (err) {
      onError?.(err.message || 'Upload failed');
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const sendVoice = async (blob, extra) => {
    setUploading(true);
    try {
      const file = new File([blob], `voice-${Date.now()}.webm`, { type: 'audio/webm' });
      const attachment = await uploadApi.voice(file, extra);
      onSend({ type: 'VOICE', attachments: [attachment], content: '', replyToId: replyTo?.id });
      onCancelReply?.();
    } catch (err) {
      onError?.(err.message || 'Voice upload failed');
    } finally {
      setUploading(false);
    }
  };

  const sendVideo = async (blob, extra) => {
    setUploading(true);
    try {
      const file = new File([blob], `video-note-${Date.now()}.webm`, { type: 'video/webm' });
      const attachment = await uploadApi.videoNote(file, extra);
      onSend({ type: 'VIDEO_NOTE', attachments: [attachment], content: '', replyToId: replyTo?.id });
      onCancelReply?.();
    } catch (err) {
      onError?.(err.message || 'Video circle upload failed');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="input-zone">
      {replyTo && <div className="reply-compose"><span>Reply to {replyTo.sender?.displayName}: {replyTo.content || replyTo.type}</span><button onClick={onCancelReply}><X size={15} /></button></div>}
      <div className="message-input-wrap" onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); uploadFiles([...e.dataTransfer.files]); }}>
        {emojiOpen && <div className="emoji-panel">{emojis.map((e) => <button key={e} onClick={() => setText((t) => `${t}${e}`)}>{e}</button>)}</div>}
        <input ref={fileRef} type="file" hidden multiple onChange={(e) => uploadFiles([...e.target.files])} />
        <Button variant="ghost" size="icon" disabled={disabled || uploading} onClick={() => fileRef.current.click()}><Paperclip size={18} /></Button>
        <Button variant="ghost" size="icon" disabled={disabled} onClick={() => setEmojiOpen((v) => !v)}><Smile size={18} /></Button>
        <textarea value={text} disabled={disabled} placeholder={t('messagePlaceholder')} rows={1} onChange={(e) => { setText(e.target.value); emitTyping(); }} onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendText(); } }} />
        {text.trim() ? <Button variant="primary" size="icon" onClick={sendText}><Send size={18} /></Button> : <>
          <VoiceRecorder onVoice={sendVoice} disabled={disabled || uploading} onError={onError} />
          <VideoCircleRecorder onVideo={sendVideo} disabled={disabled || uploading} onError={onError} />
        </>}
        {uploading && <span className="uploading-pill">Uploading...</span>}
      </div>
    </div>
  );
}
