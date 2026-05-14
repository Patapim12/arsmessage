const parseOrigins = (value = '') => value
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

const privateNetworkOrigins = [
  /^https?:\/\/localhost(?::\d+)?$/,
  /^https?:\/\/127\.0\.0\.1(?::\d+)?$/,
  /^https?:\/\/0\.0\.0\.0(?::\d+)?$/,
  /^https?:\/\/10\.\d{1,3}\.\d{1,3}\.\d{1,3}(?::\d+)?$/,
  /^https?:\/\/192\.168\.\d{1,3}\.\d{1,3}(?::\d+)?$/,
  /^https?:\/\/172\.(1[6-9]|2\d|3[0-1])\.\d{1,3}\.\d{1,3}(?::\d+)?$/
];

export function isAllowedCorsOrigin(origin) {
  if (!origin) return true;

  const configuredOrigins = parseOrigins(process.env.CLIENT_URL || 'http://localhost:5173');
  if (configuredOrigins.includes(origin)) return true;

  if (process.env.NODE_ENV !== 'production') {
    return privateNetworkOrigins.some((pattern) => pattern.test(origin));
  }

  return false;
}

export function getCorsOptions() {
  return {
    origin(origin, callback) {
      if (isAllowedCorsOrigin(origin)) return callback(null, true);
      return callback(new Error(`CORS blocked origin: ${origin}`));
    },
    credentials: true
  };
}
