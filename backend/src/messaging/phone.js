import { AppError } from '../utils/AppError.js';

const invalid = (detail) => new AppError(400, 'Invalid phone number', detail);

// Normalises a phone number typed by a person into E.164 (+<country><number>).
// - "+40 712 345 678", "0040712345678" -> "+40712345678"
// - "0712 345 678" (national format)   -> "+40712345678" when defaultCountry is "40"
// Only numbers whose calling code is in `allowedCountryCodes` are accepted: every message
// costs money, and limiting destinations blocks most SMS-pumping fraud.
export function normalizePhone(raw, { defaultCountry = '40', allowedCountryCodes = ['40'] } = {}) {
  if (typeof raw !== 'string' || !raw.trim()) throw invalid('phone is required');
  if (raw.length > 32 || /[^\d\s+().-]/.test(raw)) throw invalid('phone may only contain digits, spaces and + ( ) . -');

  let digits = raw.replace(/[\s().-]/g, '');
  if (digits.startsWith('00')) digits = '+' + digits.slice(2);
  if (!digits.startsWith('+')) {
    if (!digits.startsWith('0') || !defaultCountry) throw invalid('Use the international format, e.g. +40 7xx xxx xxx');
    digits = '+' + defaultCountry + digits.slice(1);
  }
  if (!/^\+[1-9]\d{7,14}$/.test(digits)) throw invalid('This does not look like a valid phone number');

  const code = allowedCountryCodes.find((c) => digits.startsWith('+' + c));
  if (!code) throw invalid('Alerts can only be sent to numbers in the supported countries');
  return digits;
}

// "+40712345678" -> "+40*******678": enough to tell numbers apart in an audit, not enough to call.
export function maskPhone(e164) {
  return e164.slice(0, 3) + '*'.repeat(Math.max(0, e164.length - 6)) + e164.slice(-3);
}
