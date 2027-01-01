const express = require('express');
const { prisma } = require('../lib/prisma');
const { analyzeMarketTrends } = require('../ml/agroModels');

const router = express.Router();

function getChange(current, prev) {
  if (!prev) return 0;
  return Number((((current - prev) / prev) * 100).toFixed(1));
}

function deriveFreshnessStatus(row, lastSyncIso) {
  if (row.dataStatus === 'manual') return 'manual';
  if (row.source === 'seed' || row.dataStatus === 'seed') return 'seed';
  const ref = row.fetchedAt ? new Date(row.fetchedAt) : lastSyncIso ? new Date(lastSyncIso) : null;
  if (!ref || Number.isNaN(ref.getTime())) return 'unavailable';
  const ageHours = (Date.now() - ref.getTime()) / (1000 * 60 * 60);
  if (ageHours <= 12) return 'live';
  if (ageHours <= 48) return 'delayed';
  return 'stale';
}

// GET /api/market/prices — Real DB-backed mandi prices with honest freshness attribution
// Never silently fabricates fake prices labeled as "live".
router.get('/prices', async (req, res, next) => {
  try {
    const { state, district, crop, market, search, from, to } = req.query;
    const limit = Math.min(300, Math.max(1, parseInt(req.query.limit, 10) || 100));

    const where = {};
    if (state && state !== 'ALL') where.state = { equals: String(state).trim(), mode: 'insensitive' };
    if (district && district !== 'ALL') where.district = { equals: String(district).trim(), mode: 'insensitive' };
    if (crop && crop !== 'ALL') where.crop = { equals: String(crop).trim(), mode: 'insensitive' };
    if (market && market !== 'ALL') where.mandi = { contains: String(market).trim(), mode: 'insensitive' };
    if (search) {
      const s = String(search).trim();
      where.OR = [
        { crop: { contains: s, mode: 'insensitive' } },
        { mandi: { contains: s, mode: 'insensitive' } },
        { district: { contains: s, mode: 'insensitive' } },
        { variety: { contains: s, mode: 'insensitive' } },
      ];
    }
    if (from || to) {
      where.fetchedAt = {};
      if (from) {
        const d = new Date(String(from));
        if (!Number.isNaN(d.getTime())) where.fetchedAt.gte = d;
      }
      if (to) {
        const d = new Date(String(to));
        if (!Number.isNaN(d.getTime())) where.fetchedAt.lte = new Date(d.setHours(23, 59, 59, 999));
      }
    }

    const [dbData, lastFetchSetting] = await Promise.all([
      prisma.mandiPrice.findMany({ where, orderBy: { fetchedAt: 'desc' }, take: limit }),
      prisma.systemSetting.findUnique({ where: { id: 'last_mandi_fetch' } }),
    ]);

    const lastUpdated = lastFetchSetting?.value || null;

    const result = dbData.map((item) => ({
      id: item.id,
      state: item.state,
      district: item.district,
      mandi: item.mandi,
      crop: item.crop,
      variety: item.variety,
      price: item.price,
      prevPrice: item.prevPrice,
      minPrice: item.minPrice,
      maxPrice: item.maxPrice,
      unit: item.unit || 'Rs/Quintal',
      source: item.source || 'agmarknet',
      dataStatus: deriveFreshnessStatus(item, lastUpdated),
      change: getChange(item.price, item.prevPrice),
      reportedDate: (item.reportedDate || item.fetchedAt).toISOString(),
      date: item.fetchedAt.toISOString(),
    }));

    const overallStatus =
      result.length === 0
        ? 'unavailable'
        : result.some((r) => r.dataStatus === 'live')
          ? 'live'
          : result.some((r) => r.dataStatus === 'delayed')
            ? 'delayed'
            : result.some((r) => r.dataStatus === 'stale')
              ? 'stale'
              : result[0].dataStatus;

    if (req.query.includeMeta === 'true') {
      return res.json({
        prices: result,
        analytics: analyzeMarketTrends(result),
        dataStatus: overallStatus,
        source: lastUpdated ? 'agmarknet-sync' : result.length ? result[0].source : 'none',
        lastUpdated,
      });
    }

    res.json(result);
  } catch (err) {
    next(err);
  }
});

// GET /api/market/trends — Statistical trend & summary metrics
router.get('/trends', async (req, res, next) => {
  try {
    const { state, district, crop } = req.query;
    const where = {};
    if (state) where.state = { equals: String(state).trim(), mode: 'insensitive' };
    if (district) where.district = { equals: String(district).trim(), mode: 'insensitive' };
    if (crop) where.crop = { equals: String(crop).trim(), mode: 'insensitive' };

    const dbData = await prisma.mandiPrice.findMany({ where, orderBy: { fetchedAt: 'desc' }, take: 200 });
    const rows = dbData.map((item) => ({
      price: item.price,
      change: getChange(item.price, item.prevPrice),
    }));

    res.json({
      success: true,
      filters: { state: state || null, district: district || null, crop: crop || null },
      analytics: analyzeMarketTrends(rows),
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/market/states
router.get('/states', async (_req, res, next) => {
  try {
    const data = await prisma.mandiPrice.findMany({
      distinct: ['state'],
      select: { state: true },
      orderBy: { state: 'asc' },
    });
    res.json(data.map((d) => d.state));
  } catch (err) {
    next(err);
  }
});

// GET /api/market/crops
router.get('/crops', async (_req, res, next) => {
  try {
    const data = await prisma.mandiPrice.findMany({
      distinct: ['crop'],
      select: { crop: true },
      orderBy: { crop: 'asc' },
    });
    res.json(data.map((d) => d.crop));
  } catch (err) {
    next(err);
  }
});

// GET /api/market/districts
router.get('/districts', async (req, res, next) => {
  try {
    const state = req.query.state ? String(req.query.state).trim() : '';
    const data = await prisma.mandiPrice.findMany({
      ...(state && state !== 'ALL' ? { where: { state: { equals: state, mode: 'insensitive' } } } : {}),
      distinct: ['district'],
      select: { district: true },
      orderBy: { district: 'asc' },
    });
    res.json(data.map((d) => d.district));
  } catch (err) {
    next(err);
  }
});

module.exports = router;
