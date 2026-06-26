import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

// Helper to generate dynamic mock prices for a given district simulating Agmarknet
function generatePrices(district: string, state: string) {
  const commodities = ['Wheat', 'Rice (Paddy)', 'Maize', 'Soyabean', 'Cotton', 'Mustard', 'Onion', 'Tomato', 'Potato'];
  
  return commodities.map(comm => {
    // Generate deterministic but realistic values
    const seed = district.charCodeAt(0) + comm.charCodeAt(0);
    const basePrice = 1500 + (seed * 10);
    const volatility = (seed % 100) - 50;
    
    return {
      commodity: comm,
      price: basePrice + volatility,
      district: district,
      state: state,
      market: `${district} APMC`,
    };
  });
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const district = searchParams.get('district') || 'Pune';
  const state = searchParams.get('state') || 'Maharashtra';

  try {
    // 1. Check Cache
    // Look for prices in this district updated within the last 1 hour
    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
    
    let prices = await prisma.mandiPrice.findMany({
      where: {
        district: district,
        updatedAt: {
          gte: oneHourAgo
        }
      }
    });

    // 2. Fetch/Regenerate if empty
    if (prices.length === 0) {
      console.log(`Cache miss for ${district}. Fetching new prices...`);
      // Simulate Agmarknet fetch
      const newPrices = generatePrices(district, state);
      
      // Save to Prisma (upsert to handle existing but old records)
      for (const p of newPrices) {
        await prisma.mandiPrice.upsert({
          where: {
            district_market_commodity: {
              district: p.district,
              market: p.market,
              commodity: p.commodity,
            }
          },
          update: {
            price: p.price,
            updatedAt: new Date(),
          },
          create: {
            commodity: p.commodity,
            price: p.price,
            district: p.district,
            state: p.state,
            market: p.market,
          }
        });
      }

      prices = await prisma.mandiPrice.findMany({
        where: { district }
      });
    }

    return NextResponse.json({
      district,
      source: 'Agmarknet (Cached)',
      data: prices,
      updatedAt: prices[0]?.updatedAt || new Date(),
    });
  } catch (error: any) {
    console.error('Market API Error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
