import { Download, FileText } from 'lucide-react';
import { fileUrl } from '../api/client.js';

function formatSize(bytes = 0) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

export default function FileAttachment({ attachment }) {
  return (
    <a className="file-card" href={fileUrl(attachment.url)} download target="_blank" rel="noreferrer">
      <FileText size={24} />
      <span><strong>{attachment.originalName || 'Document'}</strong><small>{attachment.mimeType} - {formatSize(attachment.size)}</small></span>
      <Download size={18} />
    </a>
  );
}
