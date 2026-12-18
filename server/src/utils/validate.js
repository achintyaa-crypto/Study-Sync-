// Tiny hand-written validators (no extra dependency). Every helper is strict
// about types so that objects such as { "$ne": null } coming from JSON bodies or
// `?field[$ne]=x` query strings can never reach a MongoDB query or a string method.

const OBJECT_ID_RE = /^[a-f\d]{24}$/i;
// Linear-time email check (no nested quantifiers, so no ReDoS).
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export const isObjectId = (v) => typeof v === 'string' && OBJECT_ID_RE.test(v);

export const isNonEmptyString = (v, max = Infinity) =>
  typeof v === 'string' && v.trim().length > 0 && v.trim().length <= max;

export const isEmail = (v) => typeof v === 'string' && v.length <= 254 && EMAIL_RE.test(v.trim());

export const escapeRegExp = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Error carrying an HTTP status, picked up by errorMiddleware. */
export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

/** Parse an integer query value and clamp it into [min, max]. */
export const clampInt = (value, { min, max, fallback }) => {
  const n = Number.parseInt(value, 10);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
};
