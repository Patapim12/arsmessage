import { useState } from 'react';
import { fileUrl } from '../api/client.js';
import FileAttachment from './FileAttachment.jsx';
import Modal from './Modal.jsx';

export default function MediaPreview({ attachment }) {
  const [open, setOpen] = useState(false);
  if (attachment.type === 'IMAGE') {
    return (
      <>
        <img className="message-image" src={fileUrl(attachment.url)} alt={attachment.originalName || 'Image'} onClick={() => setOpen(true)} />
        <Modal open={open} title={attachment.originalName || 'Image'} onClose={() => setOpen(false)}>
          <img className="image-modal" src={fileUrl(attachment.url)} alt="Preview" />
        </Modal>
      </>
    );
  }
  if (attachment.type === 'VIDEO') return <video className="message-video" src={fileUrl(attachment.url)} controls />;
  if (attachment.type === 'AUDIO') return <audio className="message-audio" src={fileUrl(attachment.url)} controls />;
  return <FileAttachment attachment={attachment} />;
}
