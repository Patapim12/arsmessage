import { apiFetch } from './client.js';

export const chatApi = {
  list: (archived = false) => apiFetch(`/api/chats?archived=${archived}`),
  private: (userId) => apiFetch('/api/chats/private', { method: 'POST', body: JSON.stringify({ userId }) }),
  group: (payload) => apiFetch('/api/chats/group', { method: 'POST', body: JSON.stringify(payload) }),
  channel: (payload) => apiFetch('/api/chats/channel', { method: 'POST', body: JSON.stringify(payload) }),
  official: () => apiFetch('/api/chats/official/me'),
  get: (chatId) => apiFetch(`/api/chats/${chatId}`),
  update: (chatId, payload) => apiFetch(`/api/chats/${chatId}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  channelSettings: (chatId, payload) => apiFetch(`/api/chats/${chatId}/settings`, { method: 'PATCH', body: JSON.stringify(payload) }),
  addChannelAdmin: (chatId, payload) => apiFetch(`/api/chats/${chatId}/admins`, { method: 'POST', body: JSON.stringify(payload) }),
  removeChannelAdmin: (chatId, userId) => apiFetch(`/api/chats/${chatId}/admins/${userId}`, { method: 'DELETE' }),
  addMembers: (chatId, memberIds) => apiFetch(`/api/chats/${chatId}/members`, { method: 'POST', body: JSON.stringify({ memberIds }) }),
  removeMember: (chatId, userId) => apiFetch(`/api/chats/${chatId}/members/${userId}`, { method: 'DELETE' }),
  messages: (chatId, search = '') => apiFetch(`/api/chats/${chatId}/messages${search ? `?search=${encodeURIComponent(search)}` : ''}`),
  send: (chatId, payload) => apiFetch(`/api/chats/${chatId}/messages`, { method: 'POST', body: JSON.stringify(payload) }),
  edit: (messageId, content) => apiFetch(`/api/messages/${messageId}`, { method: 'PATCH', body: JSON.stringify({ content }) }),
  delete: (messageId, scope = 'me') => apiFetch(`/api/messages/${messageId}`, { method: 'DELETE', body: JSON.stringify({ scope }) }),
  markRead: (messageId) => apiFetch(`/api/messages/${messageId}/read`, { method: 'POST' }),
  react: (messageId, reaction) => apiFetch(`/api/messages/${messageId}/reactions`, { method: 'POST', body: JSON.stringify({ reaction }) }),
  unreact: (messageId, reaction) => apiFetch(`/api/messages/${messageId}/reactions/${encodeURIComponent(reaction)}`, { method: 'DELETE' }),
  pinMessage: (messageId, pinned) => apiFetch(`/api/messages/${messageId}/pin`, { method: 'POST', body: JSON.stringify({ pinned }) })
};
