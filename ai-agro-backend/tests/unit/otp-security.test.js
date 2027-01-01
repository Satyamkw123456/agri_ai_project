const { describe, it, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const { resetConfigForTests } = require('../../src/config/env');
const {
  hashOtpCode,
  verifyOtpHash,
  getOtpAvailability,
  sendOtpSms,
  setSmsSenderForTests,
  maskPhone,
} = require('../../src/lib/sms');

describe('OTP Security & MSG91 Adapter', () => {
  const origEnv = { ...process.env };

  afterEach(() => {
    setSmsSenderForTests(null);
    process.env = { ...origEnv };
    resetConfigForTests();
  });

  it('hashes OTP codes with HMAC-SHA256 bound to phone and purpose', () => {
    const hash = hashOtpCode('9876543210', 'login', '482913');
    assert.notEqual(hash, '482913');
    assert.equal(verifyOtpHash('9876543210', 'login', '482913', hash), true);
    assert.equal(verifyOtpHash('9876543210', 'login', '111111', hash), false);
    assert.equal(verifyOtpHash('9876543210', 'password_reset', '482913', hash), false);
    assert.equal(verifyOtpHash('9999999999', 'login', '482913', hash), false);
  });

  it('masks phone numbers for safe audit logging', () => {
    assert.equal(maskPhone('9876543210'), '******3210');
    assert.equal(maskPhone('1234'), '****');
  });

  it('strictly disables development stub in production when MSG91 is not configured', () => {
    process.env.NODE_ENV = 'production';
    process.env.DATABASE_URL = 'postgresql://u:p@h/db';
    process.env.JWT_SECRET = 'super_secure_test_secret_123456';
    process.env.FRONTEND_URL = 'https://app.example.com';
    process.env.SMS_PROVIDER = 'stub';
    resetConfigForTests();

    const status = getOtpAvailability();
    assert.equal(status.available, false);
    assert.equal(status.provider, 'unavailable');
  });

  it('reports msg91 available only when both auth key and template ID are set', () => {
    process.env.NODE_ENV = 'production';
    process.env.DATABASE_URL = 'postgresql://u:p@h/db';
    process.env.JWT_SECRET = 'super_secure_test_secret_123456';
    process.env.FRONTEND_URL = 'https://app.example.com';
    process.env.SMS_PROVIDER = 'msg91';
    delete process.env.MSG91_AUTH_KEY;
    delete process.env.MSG91_TEMPLATE_ID;
    resetConfigForTests();
    assert.equal(getOtpAvailability().available, false);

    process.env.MSG91_AUTH_KEY = 'test-auth-key';
    process.env.MSG91_TEMPLATE_ID = 'tpl-123';
    resetConfigForTests();
    const ok = getOtpAvailability();
    assert.equal(ok.available, true);
    assert.equal(ok.provider, 'msg91');
  });

  it('formats MSG91 v5 OTP API request properly (mocked fetch — no real SMS sent)', async () => {
    process.env.NODE_ENV = 'production';
    process.env.DATABASE_URL = 'postgresql://u:p@h/db';
    process.env.JWT_SECRET = 'super_secure_test_secret_123456';
    process.env.FRONTEND_URL = 'https://app.example.com';
    process.env.SMS_PROVIDER = 'msg91';
    process.env.MSG91_AUTH_KEY = 'fake-server-key';
    process.env.MSG91_TEMPLATE_ID = 'dlt-tpl-login';
    resetConfigForTests();

    let captured = null;
    const origFetch = global.fetch;
    global.fetch = async (url, init) => {
      captured = { url, init };
      return { ok: true, json: async () => ({ type: 'success' }) };
    };
    try {
      const result = await sendOtpSms('9876543210', '654321', { purpose: 'login' });
      assert.equal(result.provider, 'msg91');
      assert.equal(captured.url, 'https://control.msg91.com/api/v5/otp');
      assert.equal(captured.init.headers.authkey, 'fake-server-key');
      const body = JSON.parse(captured.init.body);
      assert.equal(body.mobile, '919876543210');
      assert.equal(body.template_id, 'dlt-tpl-login');
      assert.equal(body.otp, '654321');
    } finally {
      global.fetch = origFetch;
    }
  });
});
