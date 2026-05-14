import { apiFetch } from './client.js';

export const userApi = {
  search: (q) => apiFetch(`/api/users/search?q=${encodeURIComponent(q)}`),
  get: (id) => apiFetch(`/api/users/${id}`),
  updateMe: (payload) => apiFetch('/api/users/me', { method: 'PATCH', body: JSON.stringify(payload) }),
  uploadAvatar: (file) => {
    const form = new FormData();
    form.append('file', file);
    return apiFetch('/api/users/me/avatar', { method: 'POST', body: form });
  },
  removeAvatar: () => apiFetch('/api/users/me/avatar', { method: 'DELETE' })
};

export const privacyApi = {
  get: () => apiFetch('/api/privacy'),
  update: (payload) => apiFetch('/api/privacy', { method: 'PATCH', body: JSON.stringify(payload) })
};

export const contactApi = {
  list: () => apiFetch('/api/contacts'),
  add: (userId) => apiFetch(`/api/contacts/${userId}`, { method: 'POST' }),
  remove: (userId) => apiFetch(`/api/contacts/${userId}`, { method: 'DELETE' })
};

export const blockApi = {
  list: () => apiFetch('/api/blocks'),
  add: (userId) => apiFetch(`/api/blocks/${userId}`, { method: 'POST' }),
  remove: (userId) => apiFetch(`/api/blocks/${userId}`, { method: 'DELETE' })
};
