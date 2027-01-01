const crypto = require('crypto');

/**
 * Magic-byte verification for uploaded images so client-spoofed MIME types are rejected.
 * Supports JPEG, PNG, and WebP.
 */
function verifyImageMagicBytes(buffer, declaredMime) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 12) {
    return false;
  }

  // JPEG: FF D8 FF
  const isJpeg = buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  const isPng =
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a;
  // WebP: RIFF....WEBP
  const isWebp =
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP';

  if (declaredMime === 'image/jpeg') return isJpeg;
  if (declaredMime === 'image/png') return isPng;
  if (declaredMime === 'image/webp') return isWebp;
  return isJpeg || isPng || isWebp;
}

/**
 * OWASP CSV / Spreadsheet Formula Injection Neutralization.
 * Covers =, +, -, @, tab, CR, LF and Unicode full-width trigger equivalents.
 */
const FORMULA_TRIGGER_RE = /^[\s]*[=+\-@\t\r\n＝＋－＠]/;

function sanitizeSpreadsheetCell(value) {
  if (value === null || value === undefined) return '';
  if (typeof value === 'number' || typeof value === 'boolean') return value;
  const str = String(value);
  if (FORMULA_TRIGGER_RE.test(str)) {
    return `'${str}`;
  }
  return str;
}

function escapeCsvCell(value) {
  const safe = sanitizeSpreadsheetCell(value);
  const str = String(safe).replace(/"/g, '""');
  return `"${str}"`;
}

/**
 * Redacts phone numbers (keeps last 4 digits) for non-sensitive views/exports.
 */
function maskPhone(phone) {
  const s = String(phone || '');
  if (s.length <= 4) return '****';
  return `${'*'.repeat(Math.max(4, s.length - 4))}${s.slice(-4)}`;
}

function maskEmail(email) {
  if (!email) return null;
  const [local, domain] = String(email).split('@');
  if (!domain) return '***';
  return `${local.slice(0, 2)}***@${domain}`;
}

/**
 * Deeply redacts secret/credential fields from metadata before audit logging.
 */
const SENSITIVE_KEY_RE = /(password|secret|token|authorization|cookie|apikey|api_key|p256dh|auth)/i;

function redactObject(obj, depth = 0) {
  if (depth > 4 || obj === null || obj === undefined) return obj;
  if (typeof obj !== 'object') return obj;
  if (Array.isArray(obj)) return obj.slice(0, 50).map((item) => redactObject(item, depth + 1));

  const out = {};
  for (const [k, v] of Object.entries(obj)) {
    if (SENSITIVE_KEY_RE.test(k)) {
      out[k] = '[REDACTED]';
    } else {
      out[k] = redactObject(v, depth + 1);
    }
  }
  return out;
}

function generateCorrelationId(req) {
  const incoming = req?.headers?.['x-request-id'];
  if (incoming && /^[a-zA-Z0-9_-]{8,64}$/.test(String(incoming))) {
    return String(incoming);
  }
  return crypto.randomUUID();
}

/**
 * Masks sensitive text patterns inside farmer chat excerpts before quality review.
 */
function redactConversationText(text) {
  if (!text) return '';
  return String(text)
    .replace(/\b(\+?91[\s-]?)?[6-9]\d{9}\b/g, '[PHONE_REDACTED]')
    .replace(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g, '[EMAIL_REDACTED]')
    .replace(/\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/g, '[ID_REDACTED]');
}

/**
 * Safe URL check for external scheme/source links (blocks javascript:, data:, etc.)
 */
function isSafeHttpUrl(url) {
  if (!url) return true;
  try {
    const parsed = new URL(String(url));
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

module.exports = {
  verifyImageMagicBytes,
  sanitizeSpreadsheetCell,
  escapeCsvCell,
  maskPhone,
  maskEmail,
  redactObject,
  generateCorrelationId,
  redactConversationText,
  isSafeHttpUrl,
};
