const explicitApiUrl = import.meta.env.VITE_API_URL?.trim();

function defaultApiUrl() {
  if (typeof window === 'undefined') return 'http://localhost:5000';
  return `${window.location.protocol}//${window.location.hostname}:5000`;
}

export const API_URL = explicitApiUrl || defaultApiUrl();

export function getToken() {
  return localStorage.getItem('ars_token');
}

export function setToken(token) {
  if (token) localStorage.setItem('ars_token', token);
  else localStorage.removeItem('ars_token');
}

export function fileUrl(path) {
  if (!path) return '';
  if (path.startsWith('http') || path.startsWith('blob:') || path.startsWith('data:')) return path;
  return `${API_URL}${path}`;
}

export async function apiFetch(path, options = {}) {
  const headers = new Headers(options.headers || {});
  if (!(options.body instanceof FormData)) headers.set('Content-Type', 'application/json');
  const token = getToken();
  if (token) headers.set('Authorization', `Bearer ${token}`);
  const response = await fetch(`${API_URL}${path}`, { ...options, headers });
  const text = await response.text();
  const data = text ? JSON.parse(text) : {};
  if (!response.ok) {
    const error = new Error(data.message || 'Request failed');
    error.status = response.status;
    error.code = data.code;
    error.details = data.details;
    throw error;
  }
  return data;
}

export async function uploadFetch(path, formData) {
  return apiFetch(path, { method: 'POST', body: formData });
}
