const express = require('express');
const { PrismaClient } = require('@prisma/client');

const router = express.Router();
const prisma = new PrismaClient();

// Fallback seed data used ONLY on brand-new installs before the first cron cycle runs.
// This prevents the UI from being completely blank on launch.
const FALLBACK_SEED_DATA = [
  { id: 'mock-1', state: 'Maharashtra', district: 'Pune', mandi: 'Pune APMC', crop: 'Wheat', variety: 'Lokwan', price: 2450, prevPrice: 2390 },
  { id: 'mock-2', state: 'Maharashtra', district: 'Pune', mandi: 'Pune APMC', crop: 'Rice', variety: 'Basmati', price: 3100, prevPrice: 3137 },
  { id: 'mock-3', state: 'Maharashtra', district: 'Pune', mandi: 'Pune APMC', crop: 'Onion', variety: 'Red', price: 1800, prevPrice: 1700 },
  { id: 'mock-4', state: 'Maharashtra', district: 'Nashik', mandi: 'Lasalgaon', crop: 'Onion', variety: 'Red', price: 1650, prevPrice: 1600 },
  { id: 'mock-5', state: 'Maharashtra', district: 'Nashik', mandi: 'Lasalgaon', crop: 'Tomato', variety: 'Local', price: 1200, prevPrice: 1200 },
  { id: 'mock-6', state: 'Maharashtra', district: 'Latur', mandi: 'Latur APMC', crop: 'Soybean', variety: 'Yellow', price: 4600, prevPrice: 4530 },
  { id: 'mock-7', state: 'Maharashtra', district: 'Solapur', mandi: 'Solapur', crop: 'Pomegranate', variety: 'Bhagwa', price: 8500, prevPrice: 8800 },
  { id: 'mock-8', state: 'Maharashtra', district: 'Jalgaon', mandi: 'Jalgaon', crop: 'Cotton', variety: 'Long Staple', price: 7200, prevPrice: 7100 },
  { id: 'mock-9', state: 'Maharashtra', district: 'Jalgaon', mandi: 'Jalgaon', crop: 'Banana', variety: 'Robusta', price: 1400, prevPrice: 1350 },
];

/**
 * Helper to calculate percentage change
 */
function getChange(current, prev) {
  if (!prev) return 0;
  return Number(((current - prev) / prev * 100).toFixed(1));
}

/**
 * Helper to seed fallback data if DB is completely empty
 */
async function ensureSeeded() {
  const count = await prisma.mandiPrice.count();
  if (count === 0) {
    console.log('MandiPrice cache is empty. Seeding FALLBACK_SEED_DATA...');
    for (const item of FALLBACK_SEED_DATA) {
      await prisma.mandiPrice.create({
        data: {
          state: item.state,
          district: item.district,
          mandi: item.mandi,
          crop: item.crop,
          variety: item.variety,
          price: item.price,
          prevPrice: item.prevPrice,
          fetchedAt: new Date()
        }
      });
    }
  }
}

// ============================================
// GET /api/market/prices
// ============================================
router.get('/prices', async (req, res, next) => {
  try {
    const { state, district, crop } = req.query;
    await ensureSeeded();
    
    const whereClause = {};
    if (state) whereClause.state = { equals: state };
    // Case insensitive filter for district and crop
    if (district) whereClause.district = district;
    if (crop) whereClause.crop = crop;
    
    // Perform manual case insensitive filtering if needed, or just Prisma findMany
    const dbData = await prisma.mandiPrice.findMany({
      orderBy: { fetchedAt: 'desc' }
    });

    let filteredData = dbData;
    if (state) filteredData = filteredData.filter(d => d.state.toLowerCase() === state.toLowerCase());
    if (district) filteredData = filteredData.filter(d => d.district.toLowerCase() === district.toLowerCase());
    if (crop) filteredData = filteredData.filter(d => d.crop.toLowerCase() === crop.toLowerCase());

    const result = filteredData.map(item => ({
      id: item.id,
      state: item.state,
      district: item.district,
      mandi: item.mandi,
      crop: item.crop,
      variety: item.variety,
      price: item.price,
      change: getChange(item.price, item.prevPrice),
      date: item.fetchedAt.toISOString()
    }));

    res.json(result);
  } catch (err) {
    next(err);
  }
});

// ============================================
// GET /api/market/crops — List available crops
// ============================================
router.get('/crops', async (req, res, next) => {
  try {
    await ensureSeeded();
    const data = await prisma.mandiPrice.findMany({ select: { crop: true } });
    const crops = [...new Set(data.map(d => d.crop))].sort();
    res.json(crops);
  } catch (err) {
    next(err);
  }
});

// ============================================
// GET /api/market/districts — List available districts
// ============================================
router.get('/districts', async (req, res, next) => {
  try {
    const { state = 'Maharashtra' } = req.query;
    await ensureSeeded();
    const data = await prisma.mandiPrice.findMany({ select: { district: true, state: true } });
    const stateData = data.filter(d => d.state.toLowerCase() === state.toLowerCase());
    const districts = [...new Set(stateData.map(d => d.district))].sort();
    res.json(districts);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
