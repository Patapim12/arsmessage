import { apiFetch } from './client.js';

export const adminApi = {
  stats: () => apiFetch('/api/admin/stats'),
  users: (includeDeleted = true) => apiFetch(`/api/admin/users?includeDeleted=${includeDeleted}`),
  chats: (includeDeleted = true, type = '') => apiFetch(`/api/admin/chats?includeDeleted=${includeDeleted}${type ? `&type=${encodeURIComponent(type)}` : ''}`),
  appeals: (status = '') => apiFetch(`/api/admin/appeals${status ? `?status=${encodeURIComponent(status)}` : ''}`),
  updateAppeal: (appealId, payload) => apiFetch(`/api/admin/appeals/${appealId}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  deleteUser: (userId, reason = 'Deleted by admin') => apiFetch(`/api/admin/users/${userId}`, { method: 'DELETE', body: JSON.stringify({ reason }) }),
  restoreUser: (userId) => apiFetch(`/api/admin/users/${userId}/restore`, { method: 'POST' }),
  banUser: (userId, reason = 'Banned by admin') => apiFetch(`/api/admin/users/${userId}/ban`, { method: 'POST', body: JSON.stringify({ reason }) }),
  unbanUser: (userId) => apiFetch(`/api/admin/users/${userId}/unban`, { method: 'POST' }),
  deleteChat: (chatId, reason = 'Deleted by admin') => apiFetch(`/api/admin/chats/${chatId}`, { method: 'DELETE', body: JSON.stringify({ reason }) }),
  restoreChat: (chatId) => apiFetch(`/api/admin/chats/${chatId}/restore`, { method: 'POST' }),
  sendOfficial: (payload) => apiFetch('/api/admin/official-messages', { method: 'POST', body: JSON.stringify(payload) })
};
