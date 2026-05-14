import { apiFetch } from './client.js';

function formFor(file, extra = {}) {
  const form = new FormData();
  form.append('file', file);
  Object.entries(extra).forEach(([key, value]) => form.append(key, value));
  return form;
}

export const uploadApi = {
  media: (file) => apiFetch('/api/uploads/media', { method: 'POST', body: formFor(file) }).then((d) => d.attachment),
  voice: (file, extra = {}) => apiFetch('/api/uploads/voice', { method: 'POST', body: formFor(file, extra) }).then((d) => d.attachment),
  videoNote: (file, extra = {}) => apiFetch('/api/uploads/video-note', { method: 'POST', body: formFor(file, extra) }).then((d) => d.attachment),
  document: (file) => apiFetch('/api/uploads/document', { method: 'POST', body: formFor(file) }).then((d) => d.attachment)
};
