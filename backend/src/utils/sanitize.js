export function cleanString(value, max = 2000) {
  if (typeof value !== 'string') return '';
  return value.replace(/[<>]/g, '').trim().slice(0, max);
}

export function normalizeUsername(value) {
  return cleanString(value, 32).toLowerCase();
}

export function normalizeEmail(value) {
  return cleanString(value, 254).toLowerCase();
}

export function assertUsername(username) {
  return /^[a-z0-9_\.]{3,32}$/.test(username);
}

export function assertPassword(password) {
  return typeof password === 'string' && password.length >= 8 && password.length <= 128;
}
