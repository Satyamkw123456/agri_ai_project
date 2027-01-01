const { prisma } = require('../lib/prisma');
const { getConfig } = require('../config/env');

let customMarketFetch = null;
function setMarketFetchForTests(fn) {
  customMarketFetch = fn;
}

/**
 * Fetches latest Mandi prices from Agmarknet (data.gov.in).
 * Explicitly tags records with source='agmarknet', dataStatus='live', unit='Rs/Quintal'.
 */
async function fetchMandiPrices() {
  const apiKey = getConfig().agmarknetApiKey;
  if (!apiKey || apiKey === 'REPLACE_WITH_REAL_AGMARKNET_KEY') {
    console.log('ℹ️  Skipping Agmarknet fetch: AGMARKNET_API_KEY is not configured.');
    return { skipped: true, updatedCount: 0, reason: 'missing_api_key' };
  }

  const httpFetch = customMarketFetch || fetch;
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 15000);

  try {
    const url = `https://api.data.gov.in/resource/9ef84268-d588-465a-a308-a864a43d0070?api-key=${encodeURIComponent(apiKey)}&format=json&limit=200`;
    const response = await httpFetch(url, { signal: controller.signal });

    if (!response.ok) {
      throw new Error(`Agmarknet API responded with status: ${response.status}`);
    }

    const data = await response.json();
    if (!data || !Array.isArray(data.records)) {
      throw new Error('Agmarknet API returned malformed data: expected records array.');
    }

    let updatedCount = 0;
    const now = new Date();
    for (const record of data.records) {
      const state = String(record.state || '').trim();
      const district = String(record.district || '').trim();
      const mandi = String(record.market || '').trim();
      const crop = String(record.commodity || '').trim();
      const variety = String(record.variety || 'Local').trim() || 'Local';
      const price = parseFloat(record.modal_price);
      const minPrice = parseFloat(record.min_price);
      const maxPrice = parseFloat(record.max_price);
      const reportedDate = record.arrival_date ? new Date(record.arrival_date) : now;

      if (!state || !district || !mandi || !crop || !Number.isFinite(price)) continue;

      const uniqueKey = {
        state_district_mandi_crop_variety: { state, district, mandi, crop, variety },
      };

      const existing = await prisma.mandiPrice.findUnique({ where: uniqueKey });
      const prevPrice = existing ? (price !== existing.price ? existing.price : existing.prevPrice) : price;

      await prisma.mandiPrice.upsert({
        where: uniqueKey,
        update: {
          price,
          prevPrice,
          minPrice: Number.isFinite(minPrice) ? minPrice : null,
          maxPrice: Number.isFinite(maxPrice) ? maxPrice : null,
          unit: 'Rs/Quintal',
          source: 'agmarknet',
          dataStatus: 'live',
          reportedDate: !Number.isNaN(reportedDate.getTime()) ? reportedDate : now,
          fetchedAt: now,
        },
        create: {
          state,
          district,
          mandi,
          crop,
          variety,
          price,
          prevPrice: price,
          minPrice: Number.isFinite(minPrice) ? minPrice : null,
          maxPrice: Number.isFinite(maxPrice) ? maxPrice : null,
          unit: 'Rs/Quintal',
          source: 'agmarknet',
          dataStatus: 'live',
          reportedDate: !Number.isNaN(reportedDate.getTime()) ? reportedDate : now,
          fetchedAt: now,
        },
      });
      updatedCount++;
    }

    await prisma.systemSetting.upsert({
      where: { id: 'last_mandi_fetch' },
      update: { value: now.toISOString() },
      create: { id: 'last_mandi_fetch', value: now.toISOString() },
    });

    console.log(`✅ Updated ${updatedCount} Agmarknet mandi price records.`);
    return { skipped: false, updatedCount, syncedAt: now.toISOString() };
  } catch (error) {
    const reason = error.name === 'AbortError' ? 'timeout' : error.message;
    console.warn(`⚠️  Agmarknet fetch failed (${reason}). Keeping existing cached prices.`);
    return { skipped: false, updatedCount: 0, error: reason };
  } finally {
    clearTimeout(timeoutId);
  }
}

module.exports = fetchMandiPrices;
module.exports.setMarketFetchForTests = setMarketFetchForTests;
