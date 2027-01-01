const { describe, it, beforeEach, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const { loadConfig, resetConfigForTests } = require('../../src/config/env');
const {
  computeFertilizerModel,
  computePestRiskModel,
  computeYieldModel,
  analyzeMarketTrends,
  assessFarmPolygon,
} = require('../../src/ml/agroModels');
const {
  extractJsonObject,
  routeCompletion,
  detectDisease,
  getFertilizerRecommendation,
  setFetchForTests,
} = require('../../src/services/aiService');
const { validateImageFile, uploadImage, setS3ClientForTests } = require('../../src/lib/storage');
const { validateCoordinates, owmIconToLucide } = require('../../src/services/weatherService');

describe('Config & Fail-Fast Security', () => {
  it('throws in production when DATABASE_URL, JWT_SECRET, or FRONTEND_URL are missing', () => {
    assert.throws(() => loadConfig({ NODE_ENV: 'production' }), /Missing required production/);
  });

  it('parses comma-separated ALLOWED_ORIGINS cleanly', () => {
    const cfg = loadConfig({
      NODE_ENV: 'production',
      DATABASE_URL: 'postgresql://u:p@host:5432/db',
      JWT_SECRET: 'super-strong-secret-key-123456',
      ALLOWED_ORIGINS: 'https://app.example.com/, https://www.example.com',
    });
    assert.deepEqual(cfg.allowedOrigins, ['https://app.example.com', 'https://www.example.com']);
    assert.equal(cfg.isProduction, true);
  });
});

describe('Agronomic ML Models', () => {
  it('computes NPK fertilizer dosage accurately including 0-value nitrogen', () => {
    const result = computeFertilizerModel(
      { nitrogen: 0, phosphorus: 20, potassium: 10, ph: 5.5, soilType: 'Loamy' },
      'Wheat',
      'Pre-sowing'
    );
    assert.ok(result.dosagePerAcreKg.urea > 0);
    assert.ok(result.dosagePerAcreKg.dap > 0);
    assert.ok(result.dosagePerAcreKg.mop > 0);
    assert.equal(result.phAnalysis.status, 'Acidic');
    assert.ok(result.deficiencyScore > 40);
  });

  it('scores high fungal pest risk in warm, humid, rainy weather', () => {
    const result = computePestRiskModel({ temperature: 25, humidity: 85, rainfall: 20 }, 'Tomato', 'Flowering');
    assert.equal(result.riskLevel, 'High');
    assert.ok(result.riskScore >= 65);
    assert.ok(result.componentScores.fungal >= 60);
  });

  it('handles 0°C temperature cleanly without throwing', () => {
    const result = computePestRiskModel({ temperature: 0, humidity: 50, rainfall: 0 }, 'Wheat', 'Vegetative');
    assert.equal(result.riskLevel, 'Low');
  });

  it('computes yield range, net profit, ROI, and break-even price', () => {
    const result = computeYieldModel({ crop: 'Onion', farmSize: 2, expectedPrice: 1800, investmentCost: 60000 });
    assert.equal(result.yieldRangeQuintals.expected, 170);
    assert.equal(result.grossIncomeInr, 306000);
    assert.equal(result.netProfitInr, 246000);
    assert.ok(result.roiPercent > 400);
  });

  it('analyzes market trends and returns SELL_WINDOW / WAIT / HOLD signals', () => {
    const sell = analyzeMarketTrends([{ price: 2000, change: 4.5 }, { price: 2100, change: 3.0 }]);
    assert.equal(sell.signal, 'SELL_WINDOW');
    const wait = analyzeMarketTrends([{ price: 1800, change: -4.0 }, { price: 1750, change: -3.0 }]);
    assert.equal(wait.signal, 'WAIT');
    const hold = analyzeMarketTrends([]);
    assert.equal(hold.signal, 'HOLD');
  });

  it('assesses GeoJSON farm polygon area, perimeter, and centroid', () => {
    // ~1km x ~1km box near Pune (~247 acres)
    const polygon = {
      type: 'Polygon',
      coordinates: [[[73.85, 18.52], [73.86, 18.52], [73.86, 18.53], [73.85, 18.53], [73.85, 18.52]]],
    };
    const res = assessFarmPolygon(polygon);
    assert.ok(res.areaAcres > 200 && res.areaAcres < 350, `Expected ~288 acres, got ${res.areaAcres}`);
    assert.ok(res.perimeterMeters > 3500 && res.perimeterMeters < 5000);
    assert.equal(res.plotShape, 'compact');
  });
});

describe('3-Model AI Router (Stub Driver Tests)', () => {
  const prevEnv = { ...process.env };

  beforeEach(() => {
    resetConfigForTests();
    process.env.NODE_ENV = 'test';
    process.env.AI_MOCK_MODE = 'false';
    process.env.AI_BASE_URL = 'https://mock-ai.local/v1';
    process.env.AI_API_KEY = 'stub-key';
    process.env.AI_MODEL_PRIMARY = 'model-nemotron-1';
    process.env.AI_MODEL_VISION = 'model-vision-2';
    process.env.AI_MODEL_FALLBACK = 'model-gemma-3';
    process.env.AI_MAX_RETRIES = '0';
  });

  afterEach(() => {
    setFetchForTests(null);
    process.env = { ...prevEnv };
    resetConfigForTests();
  });

  it('extracts JSON even when wrapped in markdown fences', () => {
    const parsed = extractJsonObject('```json\n{"disease":"Rust","confidence":91}\n```');
    assert.equal(parsed.disease, 'Rust');
    assert.equal(parsed.confidence, 91);
  });

  it('falls back from Model 1 -> Model 2 -> Model 3 on failures', async () => {
    const calledModels = [];
    setFetchForTests(async (_url, opts) => {
      const body = JSON.parse(opts.body);
      calledModels.push(body.model);
      if (body.model === 'model-nemotron-1') return { ok: false, status: 429, text: async () => 'rate limited' };
      if (body.model === 'model-vision-2') return { ok: false, status: 503, text: async () => 'unavailable' };
      return {
        ok: true,
        status: 200,
        json: async () => ({ choices: [{ message: { content: 'Success from Gemma' } }] }),
      };
    });

    const out = await routeCompletion([{ role: 'user', content: 'hi' }]);
    assert.deepEqual(calledModels, ['model-nemotron-1', 'model-vision-2', 'model-gemma-3']);
    assert.equal(out.provider, 'fallback');
    assert.equal(out.content, 'Success from Gemma');
  });

  it('routes vision disease scan directly to vision-capable model', async () => {
    const calledModels = [];
    setFetchForTests(async (_url, opts) => {
      const body = JSON.parse(opts.body);
      calledModels.push(body.model);
      return {
        ok: true,
        status: 200,
        json: async () => ({
          choices: [{ message: { content: '{"detected":true,"disease":"Late Blight","confidence":88,"severity":"Moderate"}' } }],
        }),
      };
    });

    const out = await detectDisease(Buffer.from('fakeimg'), 'image/jpeg', 'Tomato');
    assert.deepEqual(calledModels, ['model-vision-2']);
    assert.equal(out.disease, 'Late Blight');
  });

  it('falls back gracefully to deterministic ML model when all AI models fail', async () => {
    setFetchForTests(async () => ({ ok: false, status: 500, text: async () => 'down' }));
    const rec = await getFertilizerRecommendation(
      { nitrogen: 20, phosphorus: 15, potassium: 10, ph: 6.8, soilType: 'Black' },
      'Cotton',
      'Vegetative',
      'mr'
    );
    assert.equal(rec._provider, 'ml-fallback:npk-agronomy-v1');
    assert.ok(rec.mlAnalysis.dosagePerAcreKg.urea >= 0);
  });
});

describe('Storage (S3 Stub) & Weather Validation', () => {
  afterEach(() => {
    setS3ClientForTests(null);
    resetConfigForTests();
  });

  it('rejects unsupported MIME types', () => {
    assert.throws(
      () => validateImageFile({ buffer: Buffer.from('x'), mimetype: 'application/pdf', size: 10 }),
      /Only JPEG, PNG, and WebP/
    );
  });

  it('uploads to S3 client stub when STORAGE_DRIVER=s3', async () => {
    let sentCommand = null;
    process.env.STORAGE_DRIVER = 's3';
    process.env.AWS_S3_BUCKET = 'agro-test-bucket';
    process.env.AWS_REGION = 'ap-south-1';
    resetConfigForTests();

    setS3ClientForTests({
      send: async (cmd) => {
        sentCommand = cmd;
        return {};
      },
    });

    const uploaded = await uploadImage({
      buffer: Buffer.from('img-bytes'),
      mimetype: 'image/png',
      size: 9,
      folder: 'scans',
    });
    assert.equal(uploaded.driver, 's3');
    assert.ok(uploaded.key.startsWith('scans/'));
    assert.equal(sentCommand.input.Bucket, 'agro-test-bucket');
  });

  it('validates weather coordinates strictly', () => {
    assert.deepEqual(validateCoordinates('18.52', '73.86'), { lat: 18.52, lon: 73.86 });
    assert.throws(() => validateCoordinates('999', '73.86'), /Invalid latitude/);
    assert.throws(() => validateCoordinates('18.52', 'abc'), /Invalid longitude/);
    assert.equal(owmIconToLucide('10d'), 'cloud-rain');
  });
});
