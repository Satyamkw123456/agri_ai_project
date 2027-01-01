const { describe, it, before, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const { resetConfigForTests } = require('../../src/config/env');
const { createApp } = require('../../src/app');
const { generateAccessToken } = require('../../src/middleware/auth');

describe('Backend API Integration & Security Tests (HTTP Layer)', () => {
  let app;
  let farmerToken;
  let analystToken;
  let editorToken;
  let adminToken;

  before(() => {
    process.env.NODE_ENV = 'test';
    process.env.AI_MOCK_MODE = 'true';
    process.env.JWT_SECRET = 'test-jwt-secret-key-at-least-32-chars!!';
    process.env.FRONTEND_URL = 'https://satyamagrotech.test';
    process.env.OPENWEATHER_API_KEY = '';
    resetConfigForTests();

    app = createApp();
    farmerToken = generateAccessToken({ id: 'user-farmer-1', phone: '9999999999', role: 'farmer', language: 'mr' });
    analystToken = generateAccessToken({ id: 'user-analyst-1', phone: '7777777777', role: 'analyst', language: 'en' });
    editorToken = generateAccessToken({ id: 'user-editor-1', phone: '6666666666', role: 'content_editor', language: 'en' });
    adminToken = generateAccessToken({ id: 'user-admin-1', phone: '8888888888', role: 'super_admin', language: 'en' });
  });

  beforeEach(() => {
    process.env.AI_MOCK_MODE = 'true';
  });

  it('GET /api/health returns liveness status, correlation header, and AI block', async () => {
    const res = await request(app).get('/api/health');
    assert.equal(res.status, 200);
    assert.equal(res.body.status, 'ok');
    assert.equal(res.body.version, '3.0.0');
    assert.ok(res.headers['x-request-id']);
    assert.ok(res.body.ai);
  });

  it('blocks non-admin farmer from ALL admin endpoints with 403', async () => {
    const endpoints = [
      '/api/admin/me',
      '/api/admin/stats',
      '/api/admin/overview',
      '/api/admin/users',
      '/api/admin/farms',
      '/api/admin/scans',
      '/api/admin/advisor',
      '/api/admin/weather',
      '/api/admin/alerts',
      '/api/admin/market',
      '/api/admin/content',
      '/api/admin/analytics',
      '/api/admin/reports/definitions',
      '/api/admin/audit-logs',
      '/api/admin/system',
      '/api/admin/settings',
    ];
    for (const ep of endpoints) {
      const res = await request(app).get(ep).set('Authorization', `Bearer ${farmerToken}`);
      assert.equal(res.status, 403, `Expected 403 for farmer on ${ep}, got ${res.status}`);
    }
  });

  it('enforces least-privilege permissions between staff roles', async () => {
    const analystSettings = await request(app).get('/api/admin/me').set('Authorization', `Bearer ${analystToken}`);
    assert.equal(analystSettings.status, 200);
    assert.equal(analystSettings.body.role, 'analyst');

    const analystRoleChange = await request(app)
      .patch('/api/admin/users/abc/role')
      .set('Authorization', `Bearer ${analystToken}`)
      .send({ role: 'super_admin', reason: 'escalation attempt' });
    assert.equal(analystRoleChange.status, 403);

    const editorPublish = await request(app)
      .patch('/api/admin/content/schemes/abc/status')
      .set('Authorization', `Bearer ${editorToken}`)
      .send({ status: 'published' });
    assert.equal(editorPublish.status, 403);

    const analystAuditReport = await request(app)
      .post('/api/admin/reports/export')
      .set('Authorization', `Bearer ${analystToken}`)
      .send({ reportType: 'audit_history', format: 'csv' });
    assert.equal(analystAuditReport.status, 403);
  });

  it('returns report definitions filtered by caller role', async () => {
    const analystDefs = await request(app)
      .get('/api/admin/reports/definitions')
      .set('Authorization', `Bearer ${analystToken}`);
    assert.equal(analystDefs.status, 200);
    assert.equal(analystDefs.body.reports.some((r) => r.key === 'audit_history'), false);

    const adminDefs = await request(app)
      .get('/api/admin/reports/definitions')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(adminDefs.status, 200);
    assert.equal(adminDefs.body.reports.some((r) => r.key === 'audit_history'), true);
  });

  it('rejects direct access to private exports directory under /uploads', async () => {
    const res = await request(app).get('/uploads/_private_exports/secret.csv');
    assert.equal(res.status, 403);
  });

  it('rejects unauthenticated requests to protected routes with 401', async () => {
    for (const ep of ['/api/farms', '/api/calendar/events', '/api/scan/history', '/api/notifications', '/api/admin/me']) {
      const res = await request(app).get(ep);
      assert.equal(res.status, 401, `Expected 401 for unauthenticated ${ep}`);
    }
  });

  it('rejects public registration without password or invalid fields', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'A', phone: '123', role: 'super_admin' });
    assert.equal(res.status, 400);
  });

  it('POST /api/fertilizer/recommend accepts 0 values and returns ML analysis + assumptions', async () => {
    const res = await request(app)
      .post('/api/fertilizer/recommend')
      .set('Authorization', `Bearer ${farmerToken}`)
      .send({ nitrogen: 0, phosphorus: 0, potassium: 0, ph: 6.5, crop: 'Wheat', growthStage: 'Pre-sowing' });
    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.ok(res.body.recommendation.mlAnalysis);
    assert.ok(res.body.recommendation.assumptions.length >= 2);
  });

  it('POST /api/pest/predict accepts 0°C temperature and includes disclaimer', async () => {
    const res = await request(app)
      .post('/api/pest/predict')
      .set('Authorization', `Bearer ${farmerToken}`)
      .send({ temperature: 0, humidity: 80, rainfall: 12, crop: 'Tomato' });
    assert.equal(res.status, 200);
    assert.ok(res.body.prediction.disclaimer);
    assert.ok(res.body.prediction.mlAnalysis.riskScore >= 0);
  });

  it('POST /api/yield/estimate converts hectares to acres and returns range + assumptions', async () => {
    const res = await request(app)
      .post('/api/yield/estimate')
      .set('Authorization', `Bearer ${farmerToken}`)
      .send({ crop: 'Soybean', farmSize: 1, areaUnit: 'hectares', expectedPrice: 4600, investmentCost: 35000 });
    assert.equal(res.status, 200);
    assert.ok(res.body.estimate.inputSummary.areaAcres > 2.4);
    assert.ok(res.body.estimate.limitations);
  });

  it('POST /api/calendar/generate & /api/scheme/find return honest suggestion disclaimers', async () => {
    const cal = await request(app)
      .post('/api/calendar/generate')
      .set('Authorization', `Bearer ${farmerToken}`)
      .send({ crop: 'Cotton', sowingDate: '2026-06-15', region: 'Maharashtra' });
    assert.equal(cal.status, 200);
    assert.equal(cal.body.calendar.isSuggestion, true);
    assert.ok(cal.body.calendar.phases.length >= 4);

    const sch = await request(app)
      .post('/api/scheme/find')
      .set('Authorization', `Bearer ${farmerToken}`)
      .send({ state: 'Maharashtra', farmSize: 2.5, crop: 'Onion' });
    assert.equal(sch.status, 200);
    assert.ok(sch.body.disclaimer);
    assert.equal(sch.body.schemes[0].needsOfficialVerification, true);
  });

  it('GET /api/weather/* rejects invalid coordinates with 400 and reports unconfigured honestly', async () => {
    const bad = await request(app).get('/api/weather/current?lat=999&lon=73');
    assert.equal(bad.status, 400);

    const ok = await request(app).get('/api/weather/bundle?lat=18.52&lon=73.86');
    assert.equal(ok.status, 200);
    assert.equal(ok.body.source, 'unconfigured');
    assert.equal(ok.body.current.temperature, null);
  });

  it('returns 404 JSON on unknown routes', async () => {
    const res = await request(app).get('/api/does-not-exist');
    assert.equal(res.status, 404);
  });

  it('GET /api/auth/email-status returns non-secret provider and policy state', async () => {
    const res = await request(app).get('/api/auth/email-status');
    assert.equal(res.status, 200);
    assert.equal(typeof res.body.available, 'boolean');
    assert.equal(typeof res.body.verificationPolicy, 'string');
    assert.equal(typeof res.body.loginOtpPolicy, 'string');
    assert.equal(res.body.brevoApiKey, undefined);
  });

  it('POST /api/auth/forgot-password-email returns 503 EMAIL_DELIVERY_UNAVAILABLE when email provider is unconfigured', async () => {
    const prevProvider = process.env.EMAIL_PROVIDER;
    const prevEnv = process.env.NODE_ENV;
    process.env.NODE_ENV = 'production';
    process.env.DATABASE_URL = 'postgresql://u:p@host:5432/db';
    process.env.JWT_SECRET = 'test-jwt-secret-key-at-least-32-chars!!';
    process.env.FRONTEND_URL = 'https://satyamagrotech.test';
    process.env.EMAIL_PROVIDER = 'unavailable';
    resetConfigForTests();

    const prodApp = createApp();
    const res = await request(prodApp)
      .post('/api/auth/forgot-password-email')
      .send({ email: 'farmer@example.com' });
    assert.equal(res.status, 503);
    assert.equal(res.body.code, 'EMAIL_DELIVERY_UNAVAILABLE');

    process.env.EMAIL_PROVIDER = prevProvider;
    process.env.NODE_ENV = prevEnv;
    resetConfigForTests();
  });

  it('rejects challenge tokens from accessing protected farmer routes', async () => {
    const { generateChallengeToken } = require('../../src/middleware/auth');
    const challenge = generateChallengeToken({
      userId: 'user-farmer-1',
      email: 'farmer@example.com',
      purpose: 'login_otp_challenge',
    });
    const res = await request(app)
      .get('/api/farms')
      .set('Authorization', `Bearer ${challenge}`);
    assert.equal(res.status, 401);
    assert.equal(res.body.code, 'SESSION_EXPIRED');
  });

  it('rejects disallowed CORS origins in production mode', async () => {
    const prev = process.env.NODE_ENV;
    process.env.NODE_ENV = 'production';
    process.env.DATABASE_URL = 'postgresql://u:p@host:5432/db';
    process.env.JWT_SECRET = 'test-jwt-secret-key-at-least-32-chars!!';
    process.env.FRONTEND_URL = 'https://satyamagrotech.test';
    resetConfigForTests();

    const prodApp = createApp();
    const res = await request(prodApp)
      .get('/api/health')
      .set('Origin', 'https://evil-site.example.com');
    assert.equal(res.status, 403);

    process.env.NODE_ENV = prev;
    resetConfigForTests();
  });
});
