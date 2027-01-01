const crypto = require('crypto');
const { getConfig } = require('../config/env');

let customSender = null;

function setSmsSenderForTests(fn) {
  customSender = fn;
}

function maskPhone(phone) {
  const d = String(phone || '').replace(/\D/g, '');
  if (d.length <= 4) return '****';
  return `${'*'.repeat(Math.max(4, d.length - 4))}${d.slice(-4)}`;
}

/**
 * Computes HMAC-SHA256 hash of a 6-digit OTP bound to phone + purpose.
 * Plaintext OTPs are NEVER persisted in PostgreSQL or written to logs.
 */
function hashOtpCode(phone, purpose, code) {
  const { jwtSecret } = getConfig();
  return crypto
    .createHmac('sha256', jwtSecret)
    .update(`${String(phone)}|${String(purpose)}|${String(code)}`)
    .digest('hex');
}

function verifyOtpHash(phone, purpose, code, storedHash) {
  if (!storedHash || typeof storedHash !== 'string') return false;
  const candidate = hashOtpCode(phone, purpose, code);
  const a = Buffer.from(candidate, 'hex');
  const b = Buffer.from(storedHash, 'hex');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

/**
 * Returns honest OTP delivery availability (NO secrets exposed).
 * Production strictly disables the development stub!
 */
function getOtpAvailability() {
  const config = getConfig();
  const provider = config.sms.provider;

  if (customSender) {
    return { available: true, provider: 'test', mode: 'test' };
  }

  if (provider === 'msg91') {
    const ready = Boolean(config.sms.msg91AuthKey && config.sms.msg91TemplateId);
    return ready
      ? { available: true, provider: 'msg91', mode: 'msg91' }
      : {
          available: false,
          provider: 'unavailable',
          mode: 'unavailable',
          reason: 'SMS OTP credentials are incomplete. Please use email/password sign-in.',
        };
  }

  if (provider === 'webhook') {
    const ready = Boolean(config.sms.webhookUrl);
    return ready
      ? { available: true, provider: 'webhook', mode: 'webhook' }
      : {
          available: false,
          provider: 'unavailable',
          mode: 'unavailable',
          reason: 'SMS delivery gateway is not configured. Please use email/password sign-in.',
        };
  }

  if (provider === 'stub' && !config.isProduction) {
    return { available: true, provider: 'stub', mode: 'stub' };
  }

  return {
    available: false,
    provider: 'unavailable',
    mode: 'unavailable',
    reason: 'SMS OTP login is currently unavailable. Please sign in with your email/phone and password.',
  };
}

/**
 * Pluggable SMS OTP dispatcher.
 * Supports MSG91 v5 OTP API (preferred for India +91), webhook, and dev-only stub.
 * Never logs raw OTP values in any environment.
 */
async function sendOtpSms(phone, code, { purpose = 'login' } = {}) {
  if (customSender) {
    return customSender(phone, code, { purpose });
  }

  const config = getConfig();
  const availability = getOtpAvailability();
  if (!availability.available) {
    const err = new Error(availability.reason || 'SMS OTP service is unavailable.');
    err.status = 503;
    throw err;
  }

  if (availability.provider === 'msg91') {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 10000);
    try {
      const digits = String(phone).replace(/\D/g, '');
      const mobile = digits.length === 10 ? `91${digits}` : digits;
      const templateId =
        purpose === 'password_reset'
          ? config.sms.msg91ResetTemplateId || config.sms.msg91TemplateId
          : config.sms.msg91TemplateId;

      const res = await fetch('https://control.msg91.com/api/v5/otp', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          authkey: config.sms.msg91AuthKey,
        },
        body: JSON.stringify({
          template_id: templateId,
          mobile,
          otp: code,
          otp_expiry: config.sms.msg91OtpExpiryMinutes || 5,
        }),
        signal: controller.signal,
      });

      const body = await res.json().catch(() => ({}));
      if (!res.ok || body?.type === 'error') {
        const err = new Error('SMS OTP provider could not deliver the message right now.');
        err.status = 503;
        throw err;
      }
      return { delivered: true, provider: 'msg91' };
    } finally {
      clearTimeout(timer);
    }
  }

  if (availability.provider === 'webhook') {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 10000);
    try {
      const res = await fetch(config.sms.webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phone,
          code,
          purpose,
          message: `Your Satyam Agrotech verification code is ${code}. Valid for 5 minutes.`,
        }),
        signal: controller.signal,
      });
      if (!res.ok) {
        const err = new Error('SMS OTP provider could not deliver the message right now.');
        err.status = 503;
        throw err;
      }
      return { delivered: true, provider: 'webhook' };
    } finally {
      clearTimeout(timer);
    }
  }

  // Dev/test stub only (strictly unreachable when NODE_ENV=production)
  if (!config.isTest) {
    console.info(`[SMS:dev-stub] OTP challenge dispatched to ${maskPhone(phone)} (purpose=${purpose}).`);
  }
  return { delivered: true, provider: 'stub' };
}

module.exports = {
  sendOtpSms,
  setSmsSenderForTests,
  getOtpAvailability,
  hashOtpCode,
  verifyOtpHash,
  maskPhone,
};
