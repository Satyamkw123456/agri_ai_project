/**
 * Kisan AI Agent Context Orchestrator
 *
 * Inspects user intent and enriches the chat prompt with real-time tools:
 * - Farmer profile & registered farm plots
 * - Live Weather & Spray Window (OpenWeather / cache)
 * - Live Mandi Market Prices & Trend Signals
 * - Baseline ML agronomic alerts
 */

const { prisma } = require('../lib/prisma');
const { getWeatherBundle } = require('./weatherService');
const { analyzeMarketTrends } = require('../ml/agroModels');

async function buildAgentToolContext(userId, messageText) {
  const query = String(messageText || '').toLowerCase();
  const contextParts = [];
  const toolsUsed = [];

  try {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        name: true,
        village: true,
        district: true,
        state: true,
        farmSize: true,
        mainCrops: true,
        language: true,
        farms: {
          where: { status: 'active' },
          take: 3,
          orderBy: { updatedAt: 'desc' },
          select: { id: true, name: true, cropType: true, area: true, areaUnit: true, latitude: true, longitude: true, soilType: true, sowingDate: true },
        },
        soilRecords: { take: 2, orderBy: { testDate: 'desc' }, select: { testDate: true, soilType: true, ph: true, nitrogen: true, phosphorus: true, potassium: true, nutrientUnit: true } },
        fertilizerApps: { take: 3, orderBy: { applicationDate: 'desc' }, select: { productName: true, quantity: true, quantityUnit: true, concentration: true, applicationDate: true, status: true } },
        irrigationRecords: { take: 3, orderBy: { irrigatedAt: 'desc' }, select: { irrigatedAt: true, method: true, durationMinutes: true, waterQuantity: true, waterUnit: true } },
      },
    });

    if (user) {
      contextParts.push(
        `Farmer Profile: ${user.name || 'Farmer'}, Location: ${[user.village, user.district, user.state].filter(Boolean).join(', ') || 'Unknown'}, Farm Size: ${user.farmSize || 'N/A'} acres, Main Crops: ${user.mainCrops || 'Not specified'}.`
      );
      if (user.farms.length > 0) {
        contextParts.push(
          `Saved Plots: ${user.farms.map((f) => `${f.name || 'Plot'} (${f.cropType || 'unset'}, ${f.area || '?'} ${f.areaUnit || 'ac'}${f.sowingDate ? `, sown ${f.sowingDate}` : ''})`).join('; ')}.`
        );
      }
      if (user.soilRecords?.length > 0) {
        const s = user.soilRecords[0];
        contextParts.push(
          `Latest Soil Record (${new Date(s.testDate).toISOString().slice(0, 10)}): Type ${s.soilType || 'N/A'}, pH ${s.ph ?? 'N/A'}, N=${s.nitrogen ?? '?'} P=${s.phosphorus ?? '?'} K=${s.potassium ?? '?'} ${s.nutrientUnit}.`
        );
        toolsUsed.push('soil_records');
      }
      if (user.fertilizerApps?.length > 0) {
        contextParts.push(
          `Recent Fertilizer Applications: ${user.fertilizerApps.map((a) => `${a.productName} ${a.quantity}${a.quantityUnit}${a.concentration ? ` (${a.concentration})` : ''} [${a.status}] on ${new Date(a.applicationDate).toISOString().slice(0, 10)}`).join('; ')}.`
        );
        toolsUsed.push('fertilizer_records');
      }
      if (user.irrigationRecords?.length > 0) {
        contextParts.push(
          `Recent Irrigation Logs: ${user.irrigationRecords.map((r) => `${r.method}${r.durationMinutes ? ` ${r.durationMinutes}min` : ''} on ${new Date(r.irrigatedAt).toISOString().slice(0, 10)}`).join('; ')}.`
        );
        toolsUsed.push('irrigation_records');
      }
      toolsUsed.push('farmer_profile');
    }

    // Weather tool intent detection
    if (/weather|rain|spray|wind|humidity|temp|forecast|पाऊस|हवामान|बारिश|मौसम|फवारणी/.test(query)) {
      const farmWithCoords = user?.farms?.find((f) => f.latitude && f.longitude);
      const bundle = await getWeatherBundle(farmWithCoords?.latitude, farmWithCoords?.longitude);
      contextParts.push(
        `Live Weather (${bundle.source}): ${bundle.current.temperature}°C, Humidity ${bundle.current.humidity}%, Wind ${bundle.current.windSpeed.toFixed(1)} km/h, Condition: ${bundle.current.condition}. Spray Status: ${bundle.spray.status} — ${bundle.spray.recommendation}`
      );
      toolsUsed.push('weather_spray_tool');
    }

    // Market / Mandi price intent detection
    if (/price|mandi|market|rate|sell|profit|भाव|बाजार|मंडी|दर|किंमत/.test(query)) {
      const prices = await prisma.mandiPrice.findMany({
        take: 10,
        orderBy: { fetchedAt: 'desc' },
        ...(user?.state ? { where: { state: { equals: user.state, mode: 'insensitive' } } } : {}),
      });
      if (prices.length > 0) {
        const formatted = prices.slice(0, 6).map((p) => {
          const chg = p.prevPrice ? (((p.price - p.prevPrice) / p.prevPrice) * 100).toFixed(1) : '0.0';
          return `${p.crop} (${p.mandi}): ₹${p.price}/q (${chg}%)`;
        });
        const trends = analyzeMarketTrends(
          prices.map((p) => ({
            price: p.price,
            change: p.prevPrice ? ((p.price - p.prevPrice) / p.prevPrice) * 100 : 0,
          }))
        );
        contextParts.push(
          `Mandi Prices: ${formatted.join(' | ')}. Market Signal: ${trends.signal} (Avg change ${trends.avgChangePercent}%).`
        );
        toolsUsed.push('mandi_market_tool');
      }
    }
  } catch (err) {
    console.warn('Agent tool context partial failure:', err.message);
  }

  return {
    toolContext: contextParts.length > 0 ? contextParts.join('\n') : null,
    toolsUsed,
  };
}

module.exports = { buildAgentToolContext };
