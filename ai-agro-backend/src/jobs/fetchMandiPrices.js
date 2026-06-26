const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function fetchMandiPrices() {
  try {
    const apiKey = process.env.AGMARKNET_API_KEY;
    if (!apiKey || apiKey === 'REPLACE_WITH_REAL_AGMARKNET_KEY') {
      console.log('Skipping Agmarknet fetch: AGMARKNET_API_KEY is missing or invalid.');
      return;
    }

    console.log('Starting Agmarknet market data fetch...');

    // Fetch from Agmarknet API via data.gov.in
    const url = `https://api.data.gov.in/resource/9ef84268-d588-465a-a308-a864a43d0070?api-key=${apiKey}&format=json&limit=200`;
    
    // Use an abort controller to timeout the unreliable government API after 15 seconds
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 15000);

    const response = await fetch(url, { signal: controller.signal });
    clearTimeout(timeoutId);

    if (!response.ok) {
      throw new Error(`Agmarknet API responded with status: ${response.status}`);
    }

    const data = await response.json();
    if (!data || !Array.isArray(data.records)) {
      throw new Error('Agmarknet API returned malformed data: expected records array.');
    }

    // Process records
    let updatedCount = 0;
    for (const record of data.records) {
      const state = record.state;
      const district = record.district;
      const mandi = record.market;
      const crop = record.commodity;
      const variety = record.variety || 'Local';
      
      // Parse modal price
      const price = parseFloat(record.modal_price);
      if (isNaN(price)) continue;

      // Ensure consistent casing for keys
      const uniqueKey = {
        state_district_mandi_crop_variety: {
          state,
          district,
          mandi,
          crop,
          variety
        }
      };

      // Get existing to compute prevPrice
      const existing = await prisma.mandiPrice.findUnique({
        where: uniqueKey
      });

      const prevPrice = existing ? existing.price : null;

      // Upsert
      await prisma.mandiPrice.upsert({
        where: uniqueKey,
        update: {
          price,
          prevPrice: price !== existing?.price ? prevPrice : existing.prevPrice,
          fetchedAt: new Date()
        },
        create: {
          state,
          district,
          mandi,
          crop,
          variety,
          price,
          prevPrice: price, // initial fetch won't have a change
          fetchedAt: new Date()
        }
      });
      updatedCount++;
    }

    console.log(`Successfully updated ${updatedCount} market prices.`);

    // Update system setting for last successful fetch
    await prisma.systemSetting.upsert({
      where: { id: 'last_mandi_fetch' },
      update: { value: new Date().toISOString() },
      create: { id: 'last_mandi_fetch', value: new Date().toISOString() }
    });

  } catch (error) {
    if (error.name === 'AbortError') {
      console.warn('Agmarknet API timeout. Using existing cached prices.');
    } else {
      console.warn('Failed to fetch from Agmarknet API. Using existing cached prices. Error:', error.message);
    }
    // We intentionally DO NOT throw or touch the DB on failure.
    // The existing cached rows remain as the last-known-good data.
  } finally {
    await prisma.$disconnect();
  }
}

module.exports = fetchMandiPrices;
