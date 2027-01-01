const crypto = require('crypto');
const { getConfig } = require('../config/env');

let customEmailSender = null;

function setEmailSenderForTests(fn) {
  customEmailSender = fn;
}

function normalizeEmail(email) {
  return String(email || '').trim().toLowerCase();
}

function maskEmail(email) {
  const clean = normalizeEmail(email);
  const atIdx = clean.indexOf('@');
  if (atIdx <= 0) return '***';
  const local = clean.slice(0, atIdx);
  const domain = clean.slice(atIdx + 1);
  const visible = local.length <= 2 ? local[0] : local.slice(0, 2);
  return `${visible}${'*'.repeat(Math.max(2, Math.min(5, local.length - visible.length)))}@${domain}`;
}

const FREE_WEBMAIL_DOMAINS = new Set([
  'gmail.com',
  'googlemail.com',
  'yahoo.com',
  'yahoo.in',
  'hotmail.com',
  'outlook.com',
  'live.com',
  'rediffmail.com',
]);

function isFreeWebmailSender(email) {
  const atIdx = normalizeEmail(email).indexOf('@');
  if (atIdx < 0) return false;
  return FREE_WEBMAIL_DOMAINS.has(normalizeEmail(email).slice(atIdx + 1));
}

/**
 * Computes keyed HMAC-SHA256 hash of a 6-digit email OTP bound to normalized email + purpose.
 * Plaintext OTP codes are NEVER stored in PostgreSQL or written to logs.
 */
function hashEmailOtpCode(email, purpose, code) {
  const { otpHmacSecret } = getConfig();
  return crypto
    .createHmac('sha256', otpHmacSecret)
    .update(`email-otp|${normalizeEmail(email)}|${String(purpose)}|${String(code)}`)
    .digest('hex');
}

function verifyEmailOtpHash(email, purpose, code, storedHash) {
  if (!storedHash || typeof storedHash !== 'string') return false;
  const candidate = hashEmailOtpCode(email, purpose, String(code).trim());
  const a = Buffer.from(candidate, 'hex');
  const b = Buffer.from(storedHash, 'hex');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

/**
 * Returns non-secret transactional email availability & policy state.
 * Production strictly disables the development stub!
 */
function getEmailAvailability() {
  const config = getConfig();
  const { provider, brevoApiKey, fromEmail, webhookUrl, verificationPolicy, loginOtpPolicy } = config.email;

  if (customEmailSender) {
    return {
      available: true,
      provider: 'test',
      verificationPolicy,
      loginOtpPolicy,
      cooldownSeconds: 60,
    };
  }

  if (provider === 'brevo') {
    const ready = Boolean(brevoApiKey && fromEmail);
    if (!ready) {
      return {
        available: false,
        provider: 'unavailable',
        verificationPolicy,
        loginOtpPolicy,
        cooldownSeconds: 60,
        reason: 'Email delivery credentials (BREVO_API_KEY and EMAIL_FROM) are incomplete.',
      };
    }
    return {
      available: true,
      provider: 'brevo',
      verificationPolicy,
      loginOtpPolicy,
      cooldownSeconds: 60,
      ...(isFreeWebmailSender(fromEmail) && {
        warning: 'Free webmail sender addresses may fail DMARC checks. Authenticate a custom domain in Brevo for reliable inbox delivery.',
      }),
    };
  }

  if (provider === 'webhook') {
    const ready = Boolean(webhookUrl);
    return ready
      ? { available: true, provider: 'webhook', verificationPolicy, loginOtpPolicy, cooldownSeconds: 60 }
      : {
          available: false,
          provider: 'unavailable',
          verificationPolicy,
          loginOtpPolicy,
          cooldownSeconds: 60,
          reason: 'Email webhook gateway is not configured.',
        };
  }

  if (provider === 'stub' && !config.isProduction) {
    return {
      available: true,
      provider: 'stub',
      verificationPolicy,
      loginOtpPolicy,
      cooldownSeconds: 60,
    };
  }

  return {
    available: false,
    provider: 'unavailable',
    verificationPolicy,
    loginOtpPolicy,
    cooldownSeconds: 60,
    reason: 'Transactional email verification is not yet configured on this server. Password sign-in remains active for registered accounts without marking email verified.',
  };
}

function escapeHtml(text) {
  return String(text || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function buildOtpEmailContent({ code, purpose, language = 'en', expiryMinutes = 10 }) {
  const lang = String(language || 'en').slice(0, 2);

  const copy = {
    verify_email: {
      en: {
        subject: 'Verify your Satyam Agrotech email',
        heading: 'Verify your email address',
        intro: 'Use this 6-digit verification code to confirm your Satyam Agrotech farmer account.',
        expiry: `This code expires in ${expiryMinutes} minutes. Do not share it with anyone.`,
        ignore: 'If you did not create an account, you can safely ignore this email.',
      },
      hi: {
        subject: 'अपना सत्यम एग्रोटेक ईमेल सत्यापित करें',
        heading: 'अपना ईमेल पता सत्यापित करें',
        intro: 'अपने सत्यम एग्रोटेक किसान खाते की पुष्टि के लिए इस 6-अंकों के कोड का उपयोग करें।',
        expiry: `यह कोड ${expiryMinutes} मिनट में समाप्त हो जाएगा। इसे किसी के साथ साझा न करें।`,
        ignore: 'यदि आपने खाता नहीं बनाया है, तो इस ईमेल को अनदेखा कर दें।',
      },
      mr: {
        subject: 'तुमचा सत्यम अ‍ॅग्रोटेक ईमेल पडताळा',
        heading: 'तुमचा ईमेल पत्ता पडताळा',
        intro: 'तुमच्या सत्यम अ‍ॅग्रोटेक शेतकरी खात्याची खात्री करण्यासाठी हा ६-अंकी कोड वापरा.',
        expiry: `हा कोड ${expiryMinutes} मिनिटांत कालबाह्य होईल. कोणाशीही शेअर करू नका.`,
        ignore: 'तुम्ही खाते तयार केले नसेल तर हा ईमेल दुर्लक्षित करा.',
      },
    },
    login_otp: {
      en: {
        subject: 'Your Satyam Agrotech sign-in code',
        heading: 'Confirm your sign-in',
        intro: 'Use this one-time 6-digit code to finish signing in to Satyam Agrotech.',
        expiry: `This code expires in ${expiryMinutes} minutes. Do not share it with anyone.`,
        ignore: 'If you did not try to sign in, please change your password right away.',
      },
      hi: {
        subject: 'आपका सत्यम एग्रोटेक साइन-इन कोड',
        heading: 'साइन-इन की पुष्टि करें',
        intro: 'सत्यम एग्रोटेक में साइन इन पूरा करने के लिए इस 6-अंकों के कोड का उपयोग करें।',
        expiry: `यह कोड ${expiryMinutes} मिनट में समाप्त हो जाएगा। इसे किसी के साथ साझा न करें।`,
        ignore: 'यदि आपने साइन इन करने का प्रयास नहीं किया, तो तुरंत अपना पासवर्ड बदलें।',
      },
      mr: {
        subject: 'तुमचा सत्यम अ‍ॅग्रोटेक साइन-इन कोड',
        heading: 'साइन-इनची खात्री करा',
        intro: 'सत्यम अ‍ॅग्रोटेक मध्ये साइन इन पूर्ण करण्यासाठी हा ६-अंकी कोड वापरा.',
        expiry: `हा कोड ${expiryMinutes} मिनिटांत कालबाह्य होईल. कोणाशीही शेअर करू नका.`,
        ignore: 'तुम्ही साइन इन करण्याचा प्रयत्न केला नसेल तर लगेच पासवर्ड बदला.',
      },
    },
    password_reset: {
      en: {
        subject: 'Reset your Satyam Agrotech password',
        heading: 'Password reset code',
        intro: 'Use this 6-digit code to set a new password for your Satyam Agrotech account.',
        expiry: `This code expires in ${expiryMinutes} minutes. Existing sessions will be signed out after reset.`,
        ignore: 'If you did not request a password reset, you can safely ignore this email.',
      },
      hi: {
        subject: 'अपना सत्यम एग्रोटेक पासवर्ड रीसेट करें',
        heading: 'पासवर्ड रीसेट कोड',
        intro: 'अपने सत्यम एग्रोटेक खाते के लिए नया पासवर्ड सेट करने हेतु इस 6-अंकों के कोड का उपयोग करें।',
        expiry: `यह कोड ${expiryMinutes} मिनट में समाप्त हो जाएगा। रीसेट के बाद पुराने सत्र बंद हो जाएंगे।`,
        ignore: 'यदि आपने रीसेट का अनुरोध नहीं किया, तो इस ईमेल को अनदेखा करें।',
      },
      mr: {
        subject: 'तुमचा सत्यम अ‍ॅग्रोटेक पासवर्ड रीसेट करा',
        heading: 'पासवर्ड रीसेट कोड',
        intro: 'तुमच्या सत्यम अ‍ॅग्रोटेक खात्यासाठी नवीन पासवर्ड ठेवण्यासाठी हा ६-अंकी कोड वापरा.',
        expiry: `हा कोड ${expiryMinutes} मिनिटांत कालबाह्य होईल. रीसेट केल्यावर जुनी सत्रे बंद होतील.`,
        ignore: 'तुम्ही रीसेटची विनंती केली नसेल तर हा ईमेल दुर्लक्षित करा.',
      },
    },
  };

  const purposeSet = copy[purpose] || copy.verify_email;
  const c = purposeSet[lang] || purposeSet.en;
  const safeCode = escapeHtml(code);

  const textContent = `${c.heading}\n\n${c.intro}\n\n${code}\n\n${c.expiry}\n\n${c.ignore}\n\n— Satyam Agrotech`;

  const htmlContent = `<!doctype html>
<html>
  <body style="margin:0;padding:24px;background:#F3F6F5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#172D32;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:480px;margin:0 auto;background:#ffffff;border:1px solid #CAD8D4;border-radius:16px;overflow:hidden;">
      <tr>
        <td style="background:#081E26;padding:20px 24px;color:#ffffff;">
          <strong style="font-size:16px;letter-spacing:0.04em;">SATYAM <span style="color:#7CE063;">AGROTECH</span></strong>
        </td>
      </tr>
      <tr>
        <td style="padding:28px 24px;">
          <h1 style="margin:0 0 10px;font-size:20px;color:#0D3B46;">${escapeHtml(c.heading)}</h1>
          <p style="margin:0 0 20px;font-size:14px;line-height:1.5;color:#496168;">${escapeHtml(c.intro)}</p>
          <div style="background:#EAF1EF;border:1.5px solid #0E4D5C;border-radius:12px;padding:16px;text-align:center;margin:0 0 20px;">
            <span style="font-size:28px;font-weight:800;letter-spacing:0.28em;color:#081E26;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;">${safeCode}</span>
          </div>
          <p style="margin:0 0 10px;font-size:12px;color:#496168;">${escapeHtml(c.expiry)}</p>
          <p style="margin:0;font-size:12px;color:#536B72;">${escapeHtml(c.ignore)}</p>
        </td>
      </tr>
    </table>
  </body>
</html>`;

  return { subject: c.subject, htmlContent, textContent };
}

/**
 * Dispatches a transactional 6-digit OTP email.
 * Never logs raw OTP values or private API keys in any environment.
 */
async function sendEmailOtp({ to, code, purpose = 'verify_email', language = 'en', expiryMinutes = 10 }) {
  const recipient = normalizeEmail(to);
  if (customEmailSender) {
    return customEmailSender({ to: recipient, code, purpose, language, expiryMinutes });
  }

  const config = getConfig();
  const availability = getEmailAvailability();
  if (!availability.available) {
    const err = new Error(availability.reason || 'Email verification service is unavailable.');
    err.status = 503;
    err.code = 'EMAIL_DELIVERY_UNAVAILABLE';
    throw err;
  }

  const content = buildOtpEmailContent({ code, purpose, language, expiryMinutes });

  if (availability.provider === 'brevo') {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 12000);
    try {
      const res = await fetch('https://api.brevo.com/v3/smtp/email', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          'api-key': config.email.brevoApiKey,
        },
        body: JSON.stringify({
          sender: {
            email: config.email.fromEmail,
            name: config.email.fromName || 'Satyam Agrotech',
          },
          to: [{ email: recipient }],
          subject: content.subject,
          htmlContent: content.htmlContent,
          textContent: content.textContent,
        }),
        signal: controller.signal,
      });

      if (!res.ok) {
        const err = new Error('Email provider could not deliver the verification code right now.');
        err.status = 503;
        err.code = 'EMAIL_DELIVERY_FAILED';
        throw err;
      }
      return { delivered: true, provider: 'brevo' };
    } finally {
      clearTimeout(timer);
    }
  }

  if (availability.provider === 'webhook') {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 12000);
    try {
      const res = await fetch(config.email.webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          to: recipient,
          subject: content.subject,
          text: content.textContent,
          html: content.htmlContent,
          purpose,
        }),
        signal: controller.signal,
      });
      if (!res.ok) {
        const err = new Error('Email provider could not deliver the verification code right now.');
        err.status = 503;
        err.code = 'EMAIL_DELIVERY_FAILED';
        throw err;
      }
      return { delivered: true, provider: 'webhook' };
    } finally {
      clearTimeout(timer);
    }
  }

  // Dev/test stub only (strictly unreachable when NODE_ENV=production)
  if (!config.isTest) {
    console.info(`[EMAIL:dev-stub] OTP email queued for ${maskEmail(recipient)} (purpose=${purpose}).`);
  }
  return { delivered: true, provider: 'stub' };
}

module.exports = {
  normalizeEmail,
  maskEmail,
  isFreeWebmailSender,
  hashEmailOtpCode,
  verifyEmailOtpHash,
  getEmailAvailability,
  buildOtpEmailContent,
  sendEmailOtp,
  setEmailSenderForTests,
};
