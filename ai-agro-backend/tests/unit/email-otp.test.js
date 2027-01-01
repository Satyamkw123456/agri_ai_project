const { describe, it, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const { resetConfigForTests } = require('../../src/config/env');
const {
  maskEmail,
  isFreeWebmailSender,
  hashEmailOtpCode,
  verifyEmailOtpHash,
  getEmailAvailability,
  buildOtpEmailContent,
  sendEmailOtp,
  setEmailSenderForTests,
} = require('../../src/lib/email');
const { generateChallengeToken, verifyChallengeToken } = require('../../src/middleware/auth');

describe('Zero-Cost Email OTP Security & Brevo Adapter', () => {
  const origEnv = { ...process.env };

  afterEach(() => {
    setEmailSenderForTests(null);
    process.env = { ...origEnv };
    resetConfigForTests();
  });

  it('hashes email OTPs with keyed HMAC-SHA256 bound to normalized email and purpose', () => {
    const hash = hashEmailOtpCode('Farmer@Example.com', 'verify_email', '739204');
    assert.notEqual(hash, '739204');
    assert.equal(verifyEmailOtpHash('farmer@example.com', 'verify_email', '739204', hash), true);
    assert.equal(verifyEmailOtpHash('farmer@example.com', 'verify_email', '000000', hash), false);
    assert.equal(verifyEmailOtpHash('farmer@example.com', 'login_otp', '739204', hash), false);
    assert.equal(verifyEmailOtpHash('other@example.com', 'verify_email', '739204', hash), false);
  });

  it('masks email addresses safely for audit logs and UI hints', () => {
    assert.equal(maskEmail('satyam@example.com'), 'sa****@example.com');
    assert.equal(maskEmail('ab@farm.in'), 'a**@farm.in');
  });

  it('detects free webmail sender domains that fail DMARC authentication in Brevo', () => {
    assert.equal(isFreeWebmailSender('myfarm@gmail.com'), true);
    assert.equal(isFreeWebmailSender('no-reply@satyamagrotech.in'), false);
  });

  it('strictly disables development stub in production when Brevo is not configured', () => {
    process.env.NODE_ENV = 'production';
    process.env.DATABASE_URL = 'postgresql://u:p@h/db';
    process.env.JWT_SECRET = 'super_secure_test_secret_123456';
    process.env.FRONTEND_URL = 'https://app.example.com';
    process.env.EMAIL_PROVIDER = 'stub';
    resetConfigForTests();

    const status = getEmailAvailability();
    assert.equal(status.available, false);
    assert.equal(status.provider, 'unavailable');
  });

  it('reports Brevo available only when BREVO_API_KEY and EMAIL_FROM are set, warning on gmail senders', () => {
    process.env.NODE_ENV = 'production';
    process.env.DATABASE_URL = 'postgresql://u:p@h/db';
    process.env.JWT_SECRET = 'super_secure_test_secret_123456';
    process.env.FRONTEND_URL = 'https://app.example.com';
    process.env.EMAIL_PROVIDER = 'brevo';
    delete process.env.BREVO_API_KEY;
    delete process.env.EMAIL_FROM;
    resetConfigForTests();
    assert.equal(getEmailAvailability().available, false);

    process.env.BREVO_API_KEY = 'xkeysib-test-only';
    process.env.EMAIL_FROM = 'satyam@gmail.com';
    resetConfigForTests();
    const gmailWarn = getEmailAvailability();
    assert.equal(gmailWarn.available, true);
    assert.equal(gmailWarn.provider, 'brevo');
    assert.ok(gmailWarn.warning);

    process.env.EMAIL_FROM = 'noreply@satyamagrotech.in';
    resetConfigForTests();
    const ok = getEmailAvailability();
    assert.equal(ok.available, true);
    assert.equal(ok.warning, undefined);
  });

  it('formats Brevo v3 SMTP API payload and localized Hindi/Marathi email content (mocked fetch)', async () => {
    process.env.NODE_ENV = 'production';
    process.env.DATABASE_URL = 'postgresql://u:p@h/db';
    process.env.JWT_SECRET = 'super_secure_test_secret_123456';
    process.env.FRONTEND_URL = 'https://app.example.com';
    process.env.EMAIL_PROVIDER = 'brevo';
    process.env.BREVO_API_KEY = 'xkeysib-server-only';
    process.env.EMAIL_FROM = 'noreply@satyamagrotech.in';
    process.env.EMAIL_FROM_NAME = 'Satyam Agrotech';
    resetConfigForTests();

    const mr = buildOtpEmailContent({ code: '123456', purpose: 'verify_email', language: 'mr', expiryMinutes: 10 });
    assert.ok(mr.subject.includes('सत्यम'));
    assert.ok(mr.textContent.includes('123456'));

    let captured = null;
    const origFetch = global.fetch;
    global.fetch = async (url, init) => {
      captured = { url, init };
      return { ok: true, json: async () => ({ messageId: 'msg-1' }) };
    };
    try {
      const result = await sendEmailOtp({ to: 'Farmer@Example.com', code: '654321', purpose: 'login_otp', language: 'hi' });
      assert.equal(result.provider, 'brevo');
      assert.equal(captured.url, 'https://api.brevo.com/v3/smtp/email');
      assert.equal(captured.init.headers['api-key'], 'xkeysib-server-only');
      const body = JSON.parse(captured.init.body);
      assert.equal(body.sender.email, 'noreply@satyamagrotech.in');
      assert.equal(body.to[0].email, 'farmer@example.com');
      assert.ok(body.textContent.includes('654321'));
    } finally {
      global.fetch = origFetch;
    }
  });

  it('rejects challenge tokens from wrong purpose', () => {
    process.env.JWT_SECRET = 'super_secure_test_secret_123456';
    resetConfigForTests();
    const token = generateChallengeToken({ userId: 'u1', email: 'a@b.com', purpose: 'login_otp_challenge' });
    const ok = verifyChallengeToken(token, 'login_otp_challenge');
    assert.equal(ok.userId, 'u1');
    assert.throws(() => verifyChallengeToken(token, 'email_verify_challenge'));
  });
});
