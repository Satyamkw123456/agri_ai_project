/**
 * Agronomic ML & Statistical Scoring Engine
 *
 * Provides deterministic, reproducible baseline ML/agronomic calculations
 * that run locally with zero external API latency and augment the 3-model LLM router
 * (also guarantees reliable outputs when offline or rate-limited).
 */

// Optimal NPK targets (kg/ha) & baseline yields (quintals/acre) for major Indian crops
const CROP_PROFILES = {
  wheat: { n: 120, p: 60, k: 40, phMin: 6.0, phMax: 7.5, yieldPerAcre: 18, tempOpt: [15, 25], humOpt: [40, 65], durationDays: 120, costPerAcre: 16000 },
  rice: { n: 100, p: 50, k: 50, phMin: 5.5, phMax: 7.0, yieldPerAcre: 22, tempOpt: [22, 34], humOpt: [60, 85], durationDays: 135, costPerAcre: 20000 },
  onion: { n: 100, p: 50, k: 100, phMin: 6.0, phMax: 7.5, yieldPerAcre: 85, tempOpt: [15, 28], humOpt: [50, 70], durationDays: 130, costPerAcre: 32000 },
  tomato: { n: 120, p: 60, k: 80, phMin: 6.0, phMax: 7.0, yieldPerAcre: 110, tempOpt: [18, 30], humOpt: [50, 70], durationDays: 115, costPerAcre: 38000 },
  soybean: { n: 30, p: 60, k: 40, phMin: 6.0, phMax: 7.2, yieldPerAcre: 9, tempOpt: [20, 32], humOpt: [50, 75], durationDays: 100, costPerAcre: 14000 },
  cotton: { n: 120, p: 60, k: 60, phMin: 6.0, phMax: 8.0, yieldPerAcre: 10, tempOpt: [21, 35], humOpt: [45, 70], durationDays: 160, costPerAcre: 26000 },
  sugarcane: { n: 250, p: 115, k: 115, phMin: 6.0, phMax: 7.8, yieldPerAcre: 420, tempOpt: [24, 36], humOpt: [60, 85], durationDays: 330, costPerAcre: 55000 },
  pomegranate: { n: 140, p: 70, k: 140, phMin: 6.5, phMax: 7.8, yieldPerAcre: 45, tempOpt: [20, 36], humOpt: [40, 65], durationDays: 180, costPerAcre: 48000 },
  maize: { n: 120, p: 60, k: 40, phMin: 5.8, phMax: 7.2, yieldPerAcre: 24, tempOpt: [18, 32], humOpt: [50, 75], durationDays: 105, costPerAcre: 15000 },
  potato: { n: 150, p: 80, k: 120, phMin: 5.2, phMax: 6.5, yieldPerAcre: 95, tempOpt: [15, 24], humOpt: [55, 75], durationDays: 100, costPerAcre: 36000 },
  default: { n: 100, p: 50, k: 50, phMin: 6.0, phMax: 7.5, yieldPerAcre: 20, tempOpt: [18, 32], humOpt: [45, 75], durationDays: 120, costPerAcre: 20000 },
};

const STAGE_MULTIPLIERS = {
  'pre-sowing': { n: 0.35, p: 0.85, k: 0.7 },
  basal: { n: 0.35, p: 0.85, k: 0.7 },
  vegetative: { n: 0.45, p: 0.15, k: 0.2 },
  flowering: { n: 0.2, p: 0.1, k: 0.3 },
  fruiting: { n: 0.1, p: 0.1, k: 0.35 },
  maturity: { n: 0.0, p: 0.0, k: 0.1 },
};

function getCropProfile(crop) {
  const key = String(crop || '').trim().toLowerCase();
  const match = Object.keys(CROP_PROFILES).find((k) => k !== 'default' && key.includes(k));
  return CROP_PROFILES[match || 'default'];
}

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function round1(v) {
  return Math.round(v * 10) / 10;
}

/**
 * 1. Fertilizer NPK Deficit & Dosage Model
 * Computes N/P/K deficit (kg/ha), converts to Urea / DAP / MOP per acre,
 * and evaluates pH correction requirements.
 */
function computeFertilizerModel(soilData, crop, growthStage = 'Pre-sowing') {
  const profile = getCropProfile(crop);
  const stageKey = String(growthStage || '').toLowerCase();
  const mult =
    Object.entries(STAGE_MULTIPLIERS).find(([k]) => stageKey.includes(k))?.[1] ||
    { n: 0.4, p: 0.4, k: 0.4 };

  const currentN = Number(soilData.nitrogen) || 0;
  const currentP = Number(soilData.phosphorus) || 0;
  const currentK = Number(soilData.potassium) || 0;
  const ph = Number(soilData.ph);

  const nDeficitKgHa = Math.max(0, profile.n - currentN);
  const pDeficitKgHa = Math.max(0, profile.p - currentP);
  const kDeficitKgHa = Math.max(0, profile.k - currentK);

  // Convert kg/ha -> kg/acre (1 ha = 2.471 acres) and apply growth-stage split
  const haToAcre = 1 / 2.47105;
  const nDose = nDeficitKgHa * haToAcre * mult.n;
  const pDose = pDeficitKgHa * haToAcre * mult.p;
  const kDose = kDeficitKgHa * haToAcre * mult.k;

  // Standard Indian fertilizer nutrient ratios: DAP (18-46-0), Urea (46-0-0), MOP (0-0-60)
  const dapKgAcre = round1(pDose / 0.46);
  const nSuppliedByDap = dapKgAcre * 0.18;
  const remainingN = Math.max(0, nDose - nSuppliedByDap);
  const ureaKgAcre = round1(remainingN / 0.46);
  const mopKgAcre = round1(kDose / 0.6);

  // Indicative subsidized INR/kg prices
  const estCost = Math.round(ureaKgAcre * 6 + dapKgAcre * 27 + mopKgAcre * 34);

  let phStatus = 'Optimal';
  let phCorrection = 'No pH amendment needed.';
  if (Number.isFinite(ph)) {
    if (ph < profile.phMin) {
      phStatus = 'Acidic';
      phCorrection = `Soil pH (${ph}) is below ideal (${profile.phMin}-${profile.phMax}). Apply agricultural lime (250-400 kg/acre) before sowing.`;
    } else if (ph > profile.phMax) {
      phStatus = 'Alkaline';
      phCorrection = `Soil pH (${ph}) is above ideal (${profile.phMin}-${profile.phMax}). Apply gypsum (200-350 kg/acre) and organic compost.`;
    }
  }

  const deficiencyScore = Math.round(
    clamp(
      ((nDeficitKgHa / profile.n) * 0.45 +
        (pDeficitKgHa / profile.p) * 0.3 +
        (kDeficitKgHa / profile.k) * 0.25) *
        100,
      0,
      100
    )
  );

  return {
    modelVersion: 'npk-agronomy-v1',
    deficiencyScore,
    deficitsKgHa: {
      nitrogen: round1(nDeficitKgHa),
      phosphorus: round1(pDeficitKgHa),
      potassium: round1(kDeficitKgHa),
    },
    dosagePerAcreKg: {
      urea: ureaKgAcre,
      dap: dapKgAcre,
      mop: mopKgAcre,
    },
    phAnalysis: { status: phStatus, idealRange: `${profile.phMin}-${profile.phMax}`, advice: phCorrection },
    estimatedCostInr: estCost,
    fallbackRecommendation: {
      fertilizer:
        [
          ureaKgAcre > 0 ? `Urea (${ureaKgAcre} kg/acre)` : null,
          dapKgAcre > 0 ? `DAP (${dapKgAcre} kg/acre)` : null,
          mopKgAcre > 0 ? `MOP (${mopKgAcre} kg/acre)` : null,
        ]
          .filter(Boolean)
          .join(' + ') || 'Balanced NPK levels — maintain with FYM / vermicompost',
      quantity: `${round1(ureaKgAcre + dapKgAcre + mopKgAcre)} kg/acre total`,
      cost: `₹${estCost.toLocaleString('en-IN')}`,
      applicationMethod: 'Split application in moist soil away from stems; incorporate basal DAP/MOP before sowing.',
      timing: `Apply during ${growthStage} stage, preferably early morning or late evening.`,
      alternatives: [
        { name: 'Vermicompost / FYM', quantity: '1-2 tonnes/acre', cost: '₹1,800 - ₹3,000' },
        { name: 'Nano Urea (foliar)', quantity: '500 ml in 150L water/acre', cost: '₹240' },
      ],
      warnings: phCorrection,
    },
  };
}

/**
 * 2. Pest Epidemiological Risk Model
 * Computes risk index (0-100) from temperature, humidity, and rainfall interactions.
 */
function computePestRiskModel(weatherData, crop, growthStage = 'Vegetative') {
  const temp = Number(weatherData.temperature) || 0;
  const humidity = Number(weatherData.humidity) || 0;
  const rainfall = Math.max(0, Number(weatherData.rainfall) || 0);

  let fungalScore = 0;
  if (humidity >= 75) fungalScore += 35;
  else if (humidity >= 60) fungalScore += 18;
  if (temp >= 18 && temp <= 30) fungalScore += 25;
  if (rainfall >= 10) fungalScore += 25;
  else if (rainfall > 0) fungalScore += 12;

  let suckingPestScore = 0;
  if (temp >= 26 && temp <= 36) suckingPestScore += 35;
  if (humidity >= 45 && humidity <= 75) suckingPestScore += 20;
  if (rainfall < 5) suckingPestScore += 15;

  let borerScore = 0;
  if (temp >= 24 && temp <= 34) borerScore += 25;
  if (humidity >= 55 && humidity <= 80) borerScore += 25;
  if (String(growthStage).toLowerCase().includes('flower') || String(growthStage).toLowerCase().includes('fruit')) {
    borerScore += 20;
  }

  const maxScore = clamp(Math.max(fungalScore, suckingPestScore, borerScore), 5, 100);
  const riskLevel = maxScore >= 65 ? 'High' : maxScore >= 38 ? 'Medium' : 'Low';

  let dominantThreat = 'Aphids / Thrips (Sucking Pests)';
  let treatmentProducts = ['Neem oil 1500 ppm (3 ml/L)', 'Imidacloprid 17.8% SL (0.5 ml/L)'];
  if (fungalScore >= suckingPestScore && fungalScore >= borerScore) {
    dominantThreat = 'Leaf Blight / Powdery Mildew (Fungal)';
    treatmentProducts = ['Trichoderma viride (bio-fungicide)', 'Mancozeb 75% WP (2.5 g/L)'];
  } else if (borerScore >= suckingPestScore && borerScore >= fungalScore) {
    dominantThreat = 'Pod / Stem Borer';
    treatmentProducts = ['Bacillus thuringiensis (Bt)', 'Emamectin Benzoate 5% SG (0.4 g/L)'];
  }

  return {
    modelVersion: 'pest-epi-v1',
    riskScore: Math.round(maxScore),
    riskLevel,
    componentScores: {
      fungal: Math.round(clamp(fungalScore, 0, 100)),
      suckingPests: Math.round(clamp(suckingPestScore, 0, 100)),
      borers: Math.round(clamp(borerScore, 0, 100)),
    },
    dominantThreat,
    fallbackPrediction: {
      pestName: dominantThreat,
      riskLevel,
      timeframe: riskLevel === 'High' ? 'Next 3-7 days' : riskLevel === 'Medium' ? 'Next 7-14 days' : 'Low near-term risk',
      reasoning: `At ${temp}°C, ${humidity}% humidity, and ${rainfall}mm rainfall for ${crop} (${growthStage}), modeled risk score is ${Math.round(maxScore)}/100.`,
      preventiveMeasures: [
        'Install yellow/blue sticky traps (8-10 per acre) for early monitoring.',
        'Avoid overhead irrigation during high humidity and ensure plot drainage.',
      ],
      treatmentProducts,
    },
  };
}

/**
 * 3. Yield & ROI Statistical Estimator
 */
function computeYieldModel(data) {
  const profile = getCropProfile(data.crop);
  const farmSize = Math.max(0.1, Number(data.farmSize) || 1);
  const hasUserPrice = data.expectedPrice !== undefined && data.expectedPrice !== null && data.expectedPrice !== '' && Number(data.expectedPrice) > 0;
  const expectedPrice = hasUserPrice ? Number(data.expectedPrice) : null;
  const hasUserCost =
    Number(data.investmentCost) >= 0 && data.investmentCost !== '' && data.investmentCost !== undefined && data.investmentCost !== null;
  const investmentCost = hasUserCost ? Number(data.investmentCost) : Math.round(profile.costPerAcre * farmSize);

  const expectedYield = round1(profile.yieldPerAcre * farmSize);
  const lowYield = round1(expectedYield * 0.85);
  const highYield = round1(expectedYield * 1.15);

  const grossIncome = expectedPrice !== null ? Math.round(expectedYield * expectedPrice) : null;
  const netProfit = grossIncome !== null ? Math.round(grossIncome - investmentCost) : null;
  const roiPercent = netProfit !== null && investmentCost > 0 ? round1((netProfit / investmentCost) * 100) : null;
  const breakEven = expectedYield > 0 ? Math.round(investmentCost / expectedYield) : null;

  return {
    modelVersion: 'yield-roi-v2',
    baselineYieldPerAcre: profile.yieldPerAcre,
    yieldRangeQuintals: { low: lowYield, expected: expectedYield, high: highYield },
    grossIncomeInr: grossIncome,
    investmentCostInr: investmentCost,
    costIsUserProvided: hasUserCost,
    priceIsUserProvided: hasUserPrice,
    netProfitInr: netProfit,
    roiPercent,
    breakEvenPricePerQuintal: breakEven,
    fallbackEstimate: {
      estimatedYield: `${lowYield} - ${highYield} Quintals`,
      grossIncome: grossIncome !== null ? `₹${grossIncome.toLocaleString('en-IN')}` : 'Enter expected price to calculate',
      netProfit: netProfit !== null ? `₹${netProfit.toLocaleString('en-IN')}` : 'Enter expected price to calculate',
      roi: roiPercent !== null ? `${roiPercent}%` : '—',
      riskFactors: [
        'Unseasonal rainfall or prolonged dry spell during flowering',
        ...(breakEven !== null ? [`Market price dropping below break-even (₹${breakEven}/quintal)`] : ['No expected market price entered — enter a price or pick a mandi rate']),
      ],
      tipsToImprove: [
        'Split Nitrogen application according to Soil Health Card guidance to reduce leaching loss.',
        'Monitor Mandi trends across 2-3 nearby districts before selling.',
      ],
    },
  };
}

/**
 * 4. Market Price Trend & Sell-Signal Model
 * Computes delta, momentum, volatility stats, and action signal across mandi records.
 */
function analyzeMarketTrends(records) {
  if (!Array.isArray(records) || records.length === 0) {
    return {
      count: 0,
      avgPrice: 0,
      minPrice: 0,
      maxPrice: 0,
      avgChangePercent: 0,
      signal: 'HOLD',
      volatility: 'low',
    };
  }

  const prices = records.map((r) => Number(r.price)).filter((n) => Number.isFinite(n));
  const changes = records.map((r) => Number(r.change)).filter((n) => Number.isFinite(n));
  const avgPrice = prices.reduce((a, b) => a + b, 0) / prices.length;
  const variance =
    prices.reduce((acc, p) => acc + Math.pow(p - avgPrice, 2), 0) / prices.length;
  const stdDev = Math.sqrt(variance);
  const cv = avgPrice > 0 ? stdDev / avgPrice : 0;
  const avgChange = changes.length ? changes.reduce((a, b) => a + b, 0) / changes.length : 0;

  let signal = 'HOLD';
  if (avgChange >= 2.5) signal = 'SELL_WINDOW';
  else if (avgChange <= -2.5) signal = 'WAIT';

  return {
    count: records.length,
    avgPrice: Math.round(avgPrice),
    minPrice: Math.min(...prices),
    maxPrice: Math.max(...prices),
    avgChangePercent: round1(avgChange),
    volatility: cv > 0.25 ? 'high' : cv > 0.12 ? 'medium' : 'low',
    signal,
  };
}

/**
 * 5. GeoJSON Farm Plot Assessment (Spherical area, perimeter, centroid, suitability)
 * Pure JS (no external native deps) so it works everywhere including Edge/containers.
 */
function assessFarmPolygon(polygonGeoJson) {
  if (!polygonGeoJson) {
    return null;
  }

  let parsed = polygonGeoJson;
  if (typeof polygonGeoJson === 'string') {
    try {
      parsed = JSON.parse(polygonGeoJson);
    } catch {
      return null;
    }
  }

  // Extract first ring of coordinates from Feature / Polygon / MultiPolygon
  const geometry = parsed.type === 'Feature' ? parsed.geometry : parsed;
  if (!geometry || !geometry.coordinates) return null;

  let ring = null;
  if (geometry.type === 'Polygon' && Array.isArray(geometry.coordinates[0])) {
    ring = geometry.coordinates[0];
  } else if (geometry.type === 'MultiPolygon' && Array.isArray(geometry.coordinates[0]?.[0])) {
    ring = geometry.coordinates[0][0];
  }
  if (!ring || ring.length < 3) return null;

  const R = 6378137; // Earth radius (m)
  const toRad = (d) => (d * Math.PI) / 180;

  // Spherical excess polygon area (Shoelace on sphere)
  let areaSum = 0;
  let perimeterMeters = 0;
  let latSum = 0;
  let lonSum = 0;
  const count = ring.length - (ring[0][0] === ring[ring.length - 1][0] && ring[0][1] === ring[ring.length - 1][1] ? 1 : 0);

  for (let i = 0; i < ring.length - 1; i++) {
    const [lon1, lat1] = ring[i];
    const [lon2, lat2] = ring[i + 1];
    areaSum += toRad(lon2 - lon1) * (2 + Math.sin(toRad(lat1)) + Math.sin(toRad(lat2)));

    // Haversine edge length
    const dLat = toRad(lat2 - lat1);
    const dLon = toRad(lon2 - lon1);
    const a =
      Math.sin(dLat / 2) ** 2 +
      Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
    perimeterMeters += 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }

  for (let i = 0; i < count; i++) {
    lonSum += ring[i][0];
    latSum += ring[i][1];
  }

  const areaSqMeters = Math.abs((areaSum * R * R) / 2);
  const areaAcres = round1(areaSqMeters / 4046.8564224);
  const areaHectares = round1(areaSqMeters / 10000);
  const perimeter = Math.round(perimeterMeters);

  return {
    areaSqMeters: Math.round(areaSqMeters),
    areaAcres,
    areaHectares,
    perimeterMeters: perimeter,
    centroid: {
      latitude: Number((latSum / count).toFixed(6)),
      longitude: Number((lonSum / count).toFixed(6)),
    },
    estimatedIrrigationZoneCount: Math.max(1, Math.min(8, Math.ceil(areaAcres / 2.5))),
    plotShape:
      perimeter > 0 && areaSqMeters > 0
        ? (4 * Math.PI * areaSqMeters) / (perimeter * perimeter) > 0.65
          ? 'compact'
          : 'elongated'
        : 'unknown',
  };
}

module.exports = {
  CROP_PROFILES,
  getCropProfile,
  computeFertilizerModel,
  computePestRiskModel,
  computeYieldModel,
  analyzeMarketTrends,
  assessFarmPolygon,
};
