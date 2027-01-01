const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { parseVoiceCalendarTask } = require('../../src/services/voiceCalendarParser');
const { computeYieldModel } = require('../../src/ml/agroModels');
const { resolveEffectiveChatLanguage } = require('../../src/services/aiService');

describe('Multilingual Voice Calendar Parser (EN / HI / MR)', () => {
  const fixedNow = new Date('2026-12-25T10:00:00+05:30');
  const farms = [{ id: 'farm-1', name: 'East Canal Plot', cropType: 'Onion' }];

  it('parses English irrigation voice command', () => {
    const res = parseVoiceCalendarTask('Add irrigation tomorrow at 8 AM for East Canal Plot', {
      preferredLang: 'en',
      farms,
      now: fixedNow,
    });
    assert.equal(res.activityType, 'irrigation');
    assert.equal(res.date, '2026-12-26');
    assert.equal(res.time, '08:00');
    assert.equal(res.farmId, 'farm-1');
    assert.equal(res.crop, 'Onion');
    assert.equal(res.needsClarification, false);
  });

  it('parses Hindi voice command in Devanagari', () => {
    const res = parseVoiceCalendarTask('कल सुबह आठ बजे सिंचाई का काम जोड़ो।', {
      preferredLang: 'hi',
      farms,
      now: fixedNow,
    });
    assert.equal(res.detectedLanguage, 'hi');
    assert.equal(res.activityType, 'irrigation');
    assert.equal(res.date, '2026-12-26');
    assert.equal(res.time, '08:00');
  });

  it('parses Marathi voice command in Devanagari', () => {
    const res = parseVoiceCalendarTask('उद्या सकाळी आठ वाजता पाणी देण्याची नोंद करा.', {
      preferredLang: 'mr',
      farms,
      now: fixedNow,
    });
    assert.equal(res.detectedLanguage, 'mr');
    assert.equal(res.activityType, 'irrigation');
    assert.equal(res.date, '2026-12-26');
    assert.equal(res.time, '08:00');
  });

  it('flags ambiguous voice input for farmer clarification instead of silently guessing', () => {
    const res = parseVoiceCalendarTask('Check something', { preferredLang: 'en', farms, now: fixedNow });
    assert.equal(res.needsClarification, true);
    assert.ok(res.clarificationQuestions.length >= 2);
  });
});

describe('Yield Model Honesty (No Arbitrary Default Price)', () => {
  it('leaves revenue/ROI null when no expected price is supplied', () => {
    const res = computeYieldModel({ crop: 'Wheat', farmSize: 2 });
    assert.equal(res.priceIsUserProvided, false);
    assert.equal(res.grossIncomeInr, null);
    assert.equal(res.netProfitInr, null);
    assert.equal(res.roiPercent, null);
    assert.ok(res.yieldRangeQuintals.expected > 0);
  });

  it('computes revenue/ROI when expected price IS explicitly provided', () => {
    const res = computeYieldModel({ crop: 'Wheat', farmSize: 2, expectedPrice: 2400, investmentCost: 30000 });
    assert.equal(res.priceIsUserProvided, true);
    assert.ok(res.grossIncomeInr > 0);
    assert.ok(res.netProfitInr !== null);
    assert.ok(res.roiPercent !== null);
    assert.ok(res.breakEvenPricePerQuintal > 0);
  });
});

describe('Multilingual AI Chat Language Resolution', () => {
  it('defaults to selected application language', () => {
    assert.equal(resolveEffectiveChatLanguage([{ role: 'user', content: 'टोमॅटोवर डाग आहेत' }], 'mr'), 'mr');
    assert.equal(resolveEffectiveChatLanguage([{ role: 'user', content: 'गेहूं में पीलापन' }], 'hi'), 'hi');
  });

  it('honors explicit user language override (e.g. Marathi asking in English)', () => {
    assert.equal(
      resolveEffectiveChatLanguage([{ role: 'user', content: 'माझ्या पिकाबद्दल सांगा, answer in English' }], 'mr'),
      'en'
    );
    assert.equal(
      resolveEffectiveChatLanguage([{ role: 'user', content: 'Explain wheat rust in Marathi' }], 'en'),
      'mr'
    );
    assert.equal(
      resolveEffectiveChatLanguage([{ role: 'user', content: 'Fertilizer advice in Hindi' }], 'en'),
      'hi'
    );
  });
});
