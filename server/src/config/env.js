// Central place for environment-derived settings that must behave identically
// everywhere (controllers, middleware, app bootstrap).

/**
 * Single source of truth for the JWT signing secret.
 * - Production/development: JWT_SECRET is mandatory, we fail fast without it.
 * - NODE_ENV=test: a fixed, clearly-labelled secret is used so tests need no setup.
 */
export const getJwtSecret = () => {
  const secret = process.env.JWT_SECRET;
  if (secret) return secret;
  if (process.env.NODE_ENV === 'test') return 'studysync-test-only-secret';
  throw new Error('JWT_SECRET environment variable is required (set it in server/.env or your host settings)');
};

const DEV_ORIGINS = ['http://localhost:5173', 'http://127.0.0.1:5173'];

/**
 * Exact-match CORS allowlist.
 * CLIENT_URL may hold one origin or a comma-separated list. The local Vite dev
 * origins are only added outside production.
 */
export const getAllowedOrigins = () => {
  const fromEnv = (process.env.CLIENT_URL || '')
    .split(',')
    .map((o) => o.trim().replace(/\/+$/, ''))
    .filter(Boolean);
  const dev = process.env.NODE_ENV === 'production' ? [] : DEV_ORIGINS;
  return [...new Set([...fromEnv, ...dev])];
};

const intFromEnv = (name, fallback) => {
  const n = parseInt(process.env[name], 10);
  return Number.isFinite(n) && n > 0 ? n : fallback;
};

export const getRateLimitConfig = () => ({
  general: intFromEnv('RATE_LIMIT_MAX', 1000), // per IP per 15 min on /api
  login: intFromEnv('LOGIN_RATE_LIMIT_MAX', 20), // failed attempts per IP per 15 min
  register: intFromEnv('REGISTER_RATE_LIMIT_MAX', 20), // per IP per hour
  newsletter: intFromEnv('NEWSLETTER_RATE_LIMIT_MAX', 10) // per IP per hour
});
