import { apiFetch } from './client.js';

export const appealsApi = {
  create: (payload) => apiFetch('/api/appeals', { method: 'POST', body: JSON.stringify(payload) })
};
