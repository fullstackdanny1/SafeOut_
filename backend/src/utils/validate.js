import { AppError } from './AppError.js';

const invalid = (detail) => new AppError(400, 'Invalid input', detail);

// Path/body ids are SERIAL integers. Anything else is a client error, not a 500.
export function parseId(value, name = 'id') {
  const s = String(value ?? '');
  if (!/^[1-9]\d{0,9}$/.test(s) || Number(s) > 2147483647) {
    throw invalid(`${name} must be a positive integer`);
  }
  return Number(s);
}

export function optionalId(value, name) {
  return value === undefined || value === null ? null : parseId(value, name);
}

export function requireEnum(value, allowed, name) {
  if (!allowed.includes(value)) {
    throw invalid(`${name} must be one of: ${allowed.join(', ')}`);
  }
  return value;
}

export function optionalEnum(value, allowed, name) {
  return value === undefined || value === null ? null : requireEnum(value, allowed, name);
}

function number(value, name, min, max, { optional }) {
  if (value === undefined || value === null || value === '') {
    if (optional) return null;
    throw invalid(`${name} is required`);
  }
  const n = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(n) || n < min || n > max) {
    throw invalid(`${name} must be a number between ${min} and ${max}`);
  }
  return n;
}

export const latitude = (v, { optional = true } = {}) => number(v, 'latitude', -90, 90, { optional });
export const longitude = (v, { optional = true } = {}) => number(v, 'longitude', -180, 180, { optional });
export const accuracy = (v) => number(v, 'location_accuracy_m', 0, 1e6, { optional: true });

export function requireString(value, name, { max = 200 } = {}) {
  if (typeof value !== 'string' || !value.trim()) throw invalid(`${name} is required`);
  if (value.length > max) throw invalid(`${name} must be at most ${max} characters`);
  return value.trim();
}

export function optionalString(value, name, { max = 200 } = {}) {
  if (value === undefined || value === null) return null;
  if (typeof value !== 'string') throw invalid(`${name} must be a string`);
  if (value.length > max) throw invalid(`${name} must be at most ${max} characters`);
  return value.trim() || null;
}

export function optionalBoolean(value, name) {
  if (value === undefined || value === null) return null;
  if (typeof value !== 'boolean') throw invalid(`${name} must be true or false`);
  return value;
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export function requireUuid(value, name) {
  if (typeof value !== 'string' || !UUID_RE.test(value)) throw invalid(`${name} is missing or invalid`);
  return value;
}
