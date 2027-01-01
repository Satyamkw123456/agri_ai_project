/**
 * 3-Model Free AI Router (OpenAI-compatible)
 *
 * Slot 1 (primary):  Nemotron / reasoning text & JSON (e.g. nvidia/llama-3.3-nemotron-super-49b-v1:free)
 * Slot 2 (vision):   Multimodal vision + text fallback (e.g. qwen/qwen2.5-vl-72b-instruct:free)
 * Slot 3 (fallback): Multilingual en/hi/mr + final fallback (e.g. google/gemma-3-27b-it:free)
 *
 * Also supports AI_MOCK_MODE=true for deterministic local/CI stub testing,
 * and falls back gracefully to deterministic ML agronomic models if all LLMs fail.
 */

const { getConfig } = require('../config/env');
const {
  computeFertilizerModel,
  computePestRiskModel,
  computeYieldModel,
  getCropProfile,
} = require('../ml/agroModels');

// Injectable fetch hook for unit/stub testing
let customFetch = null;
function setFetchForTests(fn) {
  customFetch = fn;
}

function getHttpFetch() {
  return customFetch || fetch;
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function extractJsonObject(text) {
  const cleaned = String(text || '')
    .replace(/```json\s*/gi, '')
    .replace(/```\s*/g, '')
    .trim();

  try {
    return JSON.parse(cleaned);
  } catch {
    const start = cleaned.indexOf('{');
    const end = cleaned.lastIndexOf('}');
    if (start !== -1 && end > start) {
      return JSON.parse(cleaned.slice(start, end + 1));
    }
    throw new Error('AI response did not contain valid JSON');
  }
}

function isProviderConfigured(slot) {
  return Boolean(slot && slot.baseUrl && slot.apiKey && slot.model);
}

function getAiStatus() {
  const { ai, aiMockMode } = getConfig();
  return {
    mockMode: aiMockMode,
    primary: isProviderConfigured(ai.primary) ? `configured (${ai.primary.model})` : 'not configured',
    vision: isProviderConfigured(ai.vision) ? `configured (${ai.vision.model})` : 'not configured',
    fallback: isProviderConfigured(ai.fallback) ? `configured (${ai.fallback.model})` : 'not configured',
  };
}

/**
 * Call a single OpenAI-compatible chat/completions endpoint with timeout & retry.
 */
async function callOpenAiCompatible(slot, messages, { temperature = 0.25, maxTokens = 1400, jsonMode = false } = {}) {
  const { ai } = getConfig();
  const httpFetch = getHttpFetch();
  const endpoint = `${slot.baseUrl}/chat/completions`;
  const maxAttempts = Math.max(1, ai.maxRetries + 1);

  let lastError = null;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), ai.timeoutMs);
    try {
      const body = {
        model: slot.model,
        messages,
        temperature,
        max_tokens: maxTokens,
      };
      if (jsonMode) {
        body.response_format = { type: 'json_object' };
      }

      const res = await httpFetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(slot.apiKey ? { Authorization: `Bearer ${slot.apiKey}` } : {}),
          'HTTP-Referer': getConfig().allowedOrigins[0] || 'https://satyamagrotech.local',
          'X-Title': 'Satyam Agro Tech',
        },
        body: JSON.stringify(body),
        signal: controller.signal,
      });

      // Local OpenAI-compatible servers (Ollama/llama.cpp/vLLM) sometimes reject response_format
      if (res.status === 400 && jsonMode) {
        const retryBody = { ...body };
        delete retryBody.response_format;
        const retryRes = await httpFetch(endpoint, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(slot.apiKey ? { Authorization: `Bearer ${slot.apiKey}` } : {}),
          },
          body: JSON.stringify(retryBody),
          signal: controller.signal,
        });
        if (retryRes.ok) {
          const retryData = await retryRes.json();
          const retryContent = retryData?.choices?.[0]?.message?.content;
          if (retryContent && typeof retryContent === 'string') {
            return { content: retryContent, model: slot.model, provider: slot.name };
          }
        }
      }

      if (res.status === 429 || res.status >= 500) {
        const errBody = await res.text().catch(() => '');
        throw new Error(`HTTP ${res.status} from ${slot.model}: ${errBody.slice(0, 200)}`);
      }
      if (!res.ok) {
        const errBody = await res.text().catch(() => '');
        const nonRetryErr = new Error(`HTTP ${res.status} from ${slot.model}: ${errBody.slice(0, 200)}`);
        nonRetryErr.noRetry = true;
        throw nonRetryErr;
      }

      const data = await res.json();
      const content = data?.choices?.[0]?.message?.content;
      if (!content || typeof content !== 'string') {
        throw new Error(`Empty response from ${slot.model}`);
      }
      return { content, model: slot.model, provider: slot.name };
    } catch (err) {
      lastError = err;
      if (err.noRetry || attempt === maxAttempts) break;
      await sleep(250 * attempt + Math.floor(Math.random() * 150));
    } finally {
      clearTimeout(timer);
    }
  }

  throw lastError || new Error(`Provider ${slot.name} failed`);
}

function getOrderedSlots({ requireVision = false } = {}) {
  const { ai } = getConfig();
  const candidates = requireVision
    ? [ai.vision, ai.primary, ai.fallback].filter((s) => s.supportsVision)
    : [ai.primary, ai.vision, ai.fallback];

  // Filter out unconfigured slots while preserving priority order
  const configured = candidates.filter(isProviderConfigured);
  return configured;
}

/**
 * Execute a completion across the 3-model fallback chain.
 */
async function routeCompletion(messages, options = {}) {
  const { requireVision = false, temperature = 0.25, maxTokens = 1400, jsonMode = false } = options;
  const slots = getOrderedSlots({ requireVision });

  if (slots.length === 0) {
    const err = new Error('No AI providers configured for this request.');
    err.code = 'NO_AI_PROVIDERS';
    throw err;
  }

  const errors = [];
  for (const slot of slots) {
    try {
      const result = await callOpenAiCompatible(slot, messages, { temperature, maxTokens, jsonMode });
      return result;
    } catch (err) {
      errors.push(`${slot.name}(${slot.model}): ${err.message}`);
    }
  }

  const finalErr = new Error(`All configured AI models failed. ${errors.join(' | ')}`);
  finalErr.code = 'ALL_AI_FAILED';
  throw finalErr;
}

function languageLabel(code) {
  if (code === 'hi') return 'Hindi';
  if (code === 'mr') return 'Marathi';
  return 'English';
}

// ============================================
// 1. DISEASE DETECTION (Vision Model Priority)
// ============================================
const getDiseaseSystemPrompt = (cropType, stage1Hint) =>
  `You are an expert agricultural pathologist AI. Analyze the crop leaf or plant image and respond ONLY with a valid JSON object (no markdown fences).
Farmer's indicated crop: ${cropType}.${stage1Hint ? `\nOn-device MobileNet hint: ${stage1Hint}. Verify independently from the image.` : ''}
Required JSON structure:
{
  "detected": true/false,
  "disease": "Disease name or 'Healthy'",
  "confidence": 0-100,
  "severity": "None|Mild|Moderate|Severe|Critical",
  "cropType": "Identified crop type",
  "description": "Brief description",
  "treatment": {
    "chemical": "Recommended chemical treatment with dosage",
    "organic": "Organic/biological alternative",
    "preventive": "Preventive measures"
  },
  "costEstimate": "Approximate cost in INR per acre",
  "urgency": "Low|Medium|High|Critical"
}`;

async function detectDisease(imageBuffer, mimeType, cropType = 'Unknown', stage1Hint = null) {
  if (getConfig().aiMockMode) {
    return {
      detected: true,
      disease: stage1Hint ? `Suspected ${stage1Hint}` : 'Early Blight (Stub Analysis)',
      confidence: 86,
      severity: 'Moderate',
      cropType,
      description: 'Deterministic mock diagnosis generated in AI_MOCK_MODE.',
      treatment: {
        chemical: 'Mancozeb 75% WP @ 2.5 g/L water',
        organic: 'Neem oil 1500 ppm @ 3 ml/L + Trichoderma foliar spray',
        preventive: 'Avoid overhead watering and remove infected lower leaves.',
      },
      costEstimate: '₹450 - ₹700 per acre',
      urgency: 'Medium',
      _provider: 'mock-stub',
    };
  }

  const base64 = imageBuffer.toString('base64');
  const dataUrl = `data:${mimeType || 'image/jpeg'};base64,${base64}`;
  const messages = [
    { role: 'system', content: getDiseaseSystemPrompt(cropType, stage1Hint) },
    {
      role: 'user',
      content: [
        { type: 'text', text: 'Analyze this crop image for diseases and respond with JSON only.' },
        { type: 'image_url', image_url: { url: dataUrl } },
      ],
    },
  ];

  const completion = await routeCompletion(messages, {
    requireVision: true,
    temperature: 0.2,
    maxTokens: 1024,
    jsonMode: true,
  });

  const parsed = extractJsonObject(completion.content);
  return {
    ...parsed,
    _provider: `${completion.provider}:${completion.model}`,
  };
}

// ============================================
// 2. AGENT-ENRICHED CHAT (Crop Doctor)
// ============================================
const CHAT_SYSTEM_PROMPT = `You are "Kisan AI", a practical agricultural advisor for Indian farmers.
You may receive live TOOL CONTEXT (farmer profile, farm plots, active crop cycle, latest soil test, recent fertilizer & irrigation logs, live weather, spray window, mandi market prices). Use that real data directly instead of guessing.
Language rules (CRITICAL):
1. Default to the user's selected application language (English, Hindi in Devanagari, or Marathi in Devanagari).
2. If the user explicitly asks to answer in another language (for example, a Marathi message requesting English, or Hindi asking for Marathi), ALWAYS obey the requested language.
3. Understand mixed-language queries (Hinglish / Marathi-English) naturally and reply in the selected/requested language.
4. Preserve crop names, measurements, numeric dates, units (kg/ha, acres, guntha, °C, ₹/quintal), and chemical safety warnings accurately.
Response rules:
5. Give practical, mobile-friendly, well-structured guidance.
6. Communicate uncertainty clearly; NEVER invent diagnoses or unverified chemical doses.
7. Include safety precautions when discussing pesticides/fertilizers and recommend a local Krishi Vigyan Kendra (KVK) for confirmation.`;

function resolveEffectiveChatLanguage(messages, defaultLanguage = 'en') {
  const lastUser = [...(messages || [])].reverse().find((m) => m.role === 'user');
  const txt = String(lastUser?.content || '').toLowerCase();
  if (/\b(in english|answer in english|english madhe|इंग्रजीत|अंग्रेजी में|अंग्रेज़ी में)\b/i.test(txt)) return 'en';
  if (/\b(in marathi|marathi madhe|मराठीत|मराठी मध्ये|मराठी में)\b/i.test(txt)) return 'mr';
  if (/\b(in hindi|hindi mein|हिंदी में|हिन्दी में|हिंदीत)\b/i.test(txt)) return 'hi';
  return ['en', 'hi', 'mr'].includes(String(defaultLanguage).slice(0, 2)) ? String(defaultLanguage).slice(0, 2) : 'en';
}

async function chat(messages, userLanguage = 'en', toolContext = null) {
  const lastMsg = messages[messages.length - 1];
  const hasImage = Boolean(lastMsg && lastMsg.imageBuffer);
  const effectiveLang = resolveEffectiveChatLanguage(messages, userLanguage);

  if (getConfig().aiMockMode) {
    const snippet = (lastMsg?.content || 'image query').slice(0, 80);
    return {
      response: `[AI_MOCK_MODE | ${languageLabel(effectiveLang)}] Received: "${snippet}".${toolContext ? ' Live tool context was applied.' : ''} Consult recommended dosage and spray early morning when wind < 15 km/h.`,
      provider: 'mock-stub',
      effectiveLanguage: effectiveLang,
    };
  }

  let systemContent = `${CHAT_SYSTEM_PROMPT}\n\nRequired response language: ${languageLabel(effectiveLang)} (${effectiveLang}).`;
  if (toolContext) {
    systemContent += `\n\n--- LIVE TOOL CONTEXT ---\n${toolContext}\n--- END TOOL CONTEXT ---`;
  }

  const formatted = [
    { role: 'system', content: systemContent },
    ...messages.map((m) => {
      if (m.imageBuffer) {
        const b64 = m.imageBuffer.toString('base64');
        return {
          role: m.role,
          content: [
            { type: 'text', text: m.content || 'What can you tell me about this crop image?' },
            { type: 'image_url', image_url: { url: `data:${m.mimeType || 'image/jpeg'};base64,${b64}` } },
          ],
        };
      }
      return { role: m.role, content: m.content || '' };
    }),
  ];

  const completion = await routeCompletion(formatted, {
    requireVision: hasImage,
    temperature: 0.35,
    maxTokens: 1500,
  });

  return {
    response: completion.content,
    provider: `${completion.provider}:${completion.model}`,
    effectiveLanguage: effectiveLang,
  };
}

// ============================================
// 3. FERTILIZER RECOMMENDATION (ML + LLM)
// ============================================
async function getFertilizerRecommendation(soilData, crop, growthStage = 'Pre-sowing', language = 'en') {
  const ml = computeFertilizerModel(soilData, crop, growthStage);

  if (getConfig().aiMockMode) {
    return {
      ...ml.fallbackRecommendation,
      mlAnalysis: {
        modelVersion: ml.modelVersion,
        deficiencyScore: ml.deficiencyScore,
        deficitsKgHa: ml.deficitsKgHa,
        dosagePerAcreKg: ml.dosagePerAcreKg,
        phAnalysis: ml.phAnalysis,
      },
      _provider: 'ml-engine+mock',
    };
  }

  const prompt = `As an expert agronomist, refine this ML fertilizer calculation into practical advice. Respond ONLY with valid JSON.
Soil: N=${soilData.nitrogen}, P=${soilData.phosphorus}, K=${soilData.potassium} kg/ha, pH=${soilData.ph}, Type=${soilData.soilType}.
Crop: ${crop}, Stage: ${growthStage}, Language: ${languageLabel(language)}.
Baseline ML Dosage (per acre): Urea=${ml.dosagePerAcreKg.urea}kg, DAP=${ml.dosagePerAcreKg.dap}kg, MOP=${ml.dosagePerAcreKg.mop}kg, DeficiencyScore=${ml.deficiencyScore}/100, pHStatus=${ml.phAnalysis.status}.
JSON format: {"fertilizer":"...","quantity":"...","cost":"₹...","applicationMethod":"...","timing":"...","alternatives":[{"name":"...","quantity":"...","cost":"..."}],"warnings":"..."}`;

  try {
    const completion = await routeCompletion([{ role: 'user', content: prompt }], {
      temperature: 0.2,
      maxTokens: 1000,
      jsonMode: true,
    });
    const parsed = extractJsonObject(completion.content);
    return {
      ...parsed,
      mlAnalysis: {
        modelVersion: ml.modelVersion,
        deficiencyScore: ml.deficiencyScore,
        deficitsKgHa: ml.deficitsKgHa,
        dosagePerAcreKg: ml.dosagePerAcreKg,
        phAnalysis: ml.phAnalysis,
      },
      _provider: `${completion.provider}:${completion.model}`,
    };
  } catch {
    return {
      ...ml.fallbackRecommendation,
      mlAnalysis: {
        modelVersion: ml.modelVersion,
        deficiencyScore: ml.deficiencyScore,
        deficitsKgHa: ml.deficitsKgHa,
        dosagePerAcreKg: ml.dosagePerAcreKg,
        phAnalysis: ml.phAnalysis,
      },
      _provider: 'ml-fallback:npk-agronomy-v1',
    };
  }
}

// ============================================
// 4. PEST RISK PREDICTION (Epidemiological ML + LLM)
// ============================================
async function getPestRiskPrediction(weatherData, crop, growthStage = 'Vegetative', language = 'en') {
  const ml = computePestRiskModel(weatherData, crop, growthStage);

  if (getConfig().aiMockMode) {
    return {
      ...ml.fallbackPrediction,
      mlAnalysis: {
        modelVersion: ml.modelVersion,
        riskScore: ml.riskScore,
        componentScores: ml.componentScores,
      },
      _provider: 'ml-engine+mock',
    };
  }

  const prompt = `As an expert entomologist, refine this epidemiological pest risk score. Respond ONLY with valid JSON.
Weather: Temp=${weatherData.temperature}°C, Humidity=${weatherData.humidity}%, Rainfall=${weatherData.rainfall}mm.
Crop: ${crop}, Stage: ${growthStage}, Language: ${languageLabel(language)}.
Baseline ML Scores: Risk=${ml.riskScore}/100 (${ml.riskLevel}), Fungal=${ml.componentScores.fungal}, Sucking=${ml.componentScores.suckingPests}, Borers=${ml.componentScores.borers}.
JSON format: {"pestName":"...","riskLevel":"Low|Medium|High","timeframe":"...","reasoning":"...","preventiveMeasures":["..."],"treatmentProducts":["..."]}`;

  try {
    const completion = await routeCompletion([{ role: 'user', content: prompt }], {
      temperature: 0.25,
      maxTokens: 1000,
      jsonMode: true,
    });
    const parsed = extractJsonObject(completion.content);
    return {
      ...parsed,
      mlAnalysis: {
        modelVersion: ml.modelVersion,
        riskScore: ml.riskScore,
        componentScores: ml.componentScores,
      },
      _provider: `${completion.provider}:${completion.model}`,
    };
  } catch {
    return {
      ...ml.fallbackPrediction,
      mlAnalysis: {
        modelVersion: ml.modelVersion,
        riskScore: ml.riskScore,
        componentScores: ml.componentScores,
      },
      _provider: 'ml-fallback:pest-epi-v1',
    };
  }
}

// ============================================
// 5. CROP CALENDAR GENERATION
// ============================================
function buildFallbackCalendar(crop, sowingDate, region) {
  const profile = getCropProfile(crop);
  const start = new Date(sowingDate);
  const isValidDate = !Number.isNaN(start.getTime());
  const harvest = isValidDate ? new Date(start.getTime() + profile.durationDays * 86400000) : null;
  const harvestWindow = harvest
    ? `${harvest.toISOString().split('T')[0]} (±7 days)`
    : `~${profile.durationDays} days after sowing`;

  return {
    cropName: crop,
    estimatedDuration: `${profile.durationDays} days`,
    harvestDateWindow: harvestWindow,
    phases: [
      {
        phaseName: 'Land Preparation & Sowing',
        timeframe: 'Day 1 - Day 12',
        description: `Prepare fine tilth soil for ${crop} in ${region} and sow certified treated seeds.`,
        keyTasks: ['Deep ploughing and basal FYM/DAP', 'Seed treatment with Trichoderma', 'Light germination irrigation'],
      },
      {
        phaseName: 'Vegetative Growth',
        timeframe: 'Day 13 - Day 45',
        description: 'Focus on root development, weed control, and nitrogen top dressing.',
        keyTasks: ['First weeding at Day 20', 'Nitrogen split application', 'Monitor for sucking pests'],
      },
      {
        phaseName: 'Flowering & Fruiting',
        timeframe: `Day 46 - Day ${Math.round(profile.durationDays * 0.78)}`,
        description: 'Critical moisture and potassium stage — avoid water stress.',
        keyTasks: ['Ensure steady irrigation', 'Micronutrient/potassium foliar spray', 'Pest & blight scouting'],
      },
      {
        phaseName: 'Maturity & Harvest',
        timeframe: `Day ${Math.round(profile.durationDays * 0.78) + 1} - Day ${profile.durationDays}`,
        description: 'Withhold irrigation before harvest and check local Mandi prices.',
        keyTasks: ['Stop irrigation 7-10 days prior', 'Harvest at physiological maturity', 'Dry and grade produce'],
      },
    ],
    _provider: 'ml-fallback:calendar-v1',
  };
}

async function getCropCalendar(crop, sowingDate, region, language = 'en') {
  if (getConfig().aiMockMode) {
    return buildFallbackCalendar(crop, sowingDate, region);
  }

  const prompt = `As an expert agronomist, generate a crop lifecycle calendar. Respond ONLY with valid JSON.
Crop: ${crop}, Sowing Date: ${sowingDate}, Region: ${region}, Language: ${languageLabel(language)}.
JSON format: {"cropName":"...","estimatedDuration":"...","harvestDateWindow":"...","phases":[{"phaseName":"...","timeframe":"...","description":"...","keyTasks":["..."]}]}`;

  try {
    const completion = await routeCompletion([{ role: 'user', content: prompt }], {
      temperature: 0.3,
      maxTokens: 1500,
      jsonMode: true,
    });
    const parsed = extractJsonObject(completion.content);
    return { ...parsed, _provider: `${completion.provider}:${completion.model}` };
  } catch {
    return buildFallbackCalendar(crop, sowingDate, region);
  }
}

// ============================================
// 6. YIELD & PROFIT ESTIMATOR (Statistical ML + LLM)
// ============================================
async function getYieldEstimate(data, language = 'en') {
  const ml = computeYieldModel(data);

  if (getConfig().aiMockMode) {
    return {
      ...ml.fallbackEstimate,
      mlAnalysis: {
        modelVersion: ml.modelVersion,
        yieldRangeQuintals: ml.yieldRangeQuintals,
        grossIncomeInr: ml.grossIncomeInr,
        investmentCostInr: ml.investmentCostInr,
        netProfitInr: ml.netProfitInr,
        roiPercent: ml.roiPercent,
        breakEvenPricePerQuintal: ml.breakEvenPricePerQuintal,
      },
      _provider: 'ml-engine+mock',
    };
  }

  const prompt = `As an agricultural economist, validate and contextualize this statistical yield estimate. Respond ONLY with valid JSON.
Crop: ${data.crop}, Farm: ${data.farmSize} acres, Price: ₹${data.expectedPrice}/q, Cost: ₹${ml.investmentCostInr}, Region: ${data.region || 'India'}, Language: ${languageLabel(language)}.
Baseline Model: Yield=${ml.yieldRangeQuintals.low}-${ml.yieldRangeQuintals.high} q, Gross=₹${ml.grossIncomeInr}, Net=₹${ml.netProfitInr}, ROI=${ml.roiPercent}%, BreakEven=₹${ml.breakEvenPricePerQuintal}/q.
JSON format: {"estimatedYield":"...","grossIncome":"₹...","netProfit":"₹...","roi":"...%","riskFactors":["..."],"tipsToImprove":["..."]}`;

  try {
    const completion = await routeCompletion([{ role: 'user', content: prompt }], {
      temperature: 0.25,
      maxTokens: 1000,
      jsonMode: true,
    });
    const parsed = extractJsonObject(completion.content);
    return {
      ...parsed,
      mlAnalysis: {
        modelVersion: ml.modelVersion,
        yieldRangeQuintals: ml.yieldRangeQuintals,
        grossIncomeInr: ml.grossIncomeInr,
        investmentCostInr: ml.investmentCostInr,
        netProfitInr: ml.netProfitInr,
        roiPercent: ml.roiPercent,
        breakEvenPricePerQuintal: ml.breakEvenPricePerQuintal,
      },
      _provider: `${completion.provider}:${completion.model}`,
    };
  } catch {
    return {
      ...ml.fallbackEstimate,
      mlAnalysis: {
        modelVersion: ml.modelVersion,
        yieldRangeQuintals: ml.yieldRangeQuintals,
        grossIncomeInr: ml.grossIncomeInr,
        investmentCostInr: ml.investmentCostInr,
        netProfitInr: ml.netProfitInr,
        roiPercent: ml.roiPercent,
        breakEvenPricePerQuintal: ml.breakEvenPricePerQuintal,
      },
      _provider: 'ml-fallback:yield-roi-v1',
    };
  }
}

// ============================================
// 7. GOVERNMENT SCHEME FINDER
// ============================================
function buildFallbackSchemes(data) {
  return {
    schemes: [
      {
        name: 'PM-KISAN (Pradhan Mantri Kisan Samman Nidhi)',
        eligibility: `Small and marginal landholding farmers in ${data.state || 'India'} (${data.farmSize || 'N/A'} acres).`,
        benefits: '₹6,000 per year directly to bank account in three equal installments.',
        applicationProcess: 'Apply online at pmkisan.gov.in or via nearest CSC center.',
      },
      {
        name: 'Pradhan Mantri Fasal Bima Yojana (PMFBY)',
        eligibility: `Farmers cultivating notified crops including ${data.crop || 'major crops'}.`,
        benefits: 'Comprehensive crop insurance against natural calamities, pests, and disease.',
        applicationProcess: 'Apply via pmfby.gov.in, bank branch, or CSC before sowing cutoff.',
      },
      {
        name: 'Kisan Credit Card (KCC)',
        eligibility: `All eligible farmers in ${data.state || 'India'} including ${data.category || 'General'} category.`,
        benefits: 'Low-interest short-term crop credit (effective ~4% with timely repayment).',
        applicationProcess: 'Visit your local cooperative or nationalized bank with land records (7/12 extract).',
      },
    ],
    _provider: 'rule-fallback:schemes-v1',
  };
}

async function getGovernmentSchemes(data, language = 'en') {
  if (getConfig().aiMockMode) {
    return buildFallbackSchemes(data);
  }

  const prompt = `As an Indian agricultural policy expert, recommend up to 4 government schemes matching this farmer profile. Respond ONLY with valid JSON.
State: ${data.state}, Farm Size: ${data.farmSize} acres, Crop: ${data.crop || 'General'}, Category: ${data.category || 'General'}, Gender: ${data.gender || 'Male'}, Language: ${languageLabel(language)}.
JSON format: {"schemes":[{"name":"...","eligibility":"...","benefits":"...","applicationProcess":"..."}]}`;

  try {
    const completion = await routeCompletion([{ role: 'user', content: prompt }], {
      temperature: 0.25,
      maxTokens: 1200,
      jsonMode: true,
    });
    const parsed = extractJsonObject(completion.content);
    return {
      schemes: Array.isArray(parsed.schemes) ? parsed.schemes : buildFallbackSchemes(data).schemes,
      _provider: `${completion.provider}:${completion.model}`,
    };
  } catch {
    return buildFallbackSchemes(data);
  }
}

module.exports = {
  detectDisease,
  chat,
  getFertilizerRecommendation,
  getPestRiskPrediction,
  getCropCalendar,
  getYieldEstimate,
  getGovernmentSchemes,
  getAiStatus,
  extractJsonObject,
  resolveEffectiveChatLanguage,
  routeCompletion,
  setFetchForTests,
};
