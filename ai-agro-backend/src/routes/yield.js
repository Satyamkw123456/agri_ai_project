const express = require('express');
const { z } = require('zod');
const { prisma } = require('../lib/prisma');
const { authMiddleware } = require('../middleware/auth');
const { getYieldEstimate } = require('../services/aiService');
const { buildFarmContextSnapshot, recordFarmActivity } = require('../services/farmSyncService');
const { trackEvent } = require('../lib/telemetry');

const router = express.Router();

function convertToAcres(area, unit) {
  if (unit === 'hectares') return area * 2.47105;
  if (unit === 'guntha') return area / 40;
  return area;
}

const yieldSchema = z.object({
  crop: z.string().trim().min(1, 'Crop is required'),
  farmSize: z.coerce.number().finite().positive('Farm area must be greater than 0'),
  areaUnit: z.enum(['acres', 'hectares', 'guntha']).optional(),
  farmId: z.string().trim().nullable().optional(),
  season: z.enum(['kharif', 'rabi', 'zaid', 'perennial']).optional(),
  sowingDate: z.string().trim().optional(),
  irrigationType: z.enum(['rainfed', 'canal', 'borewell', 'drip', 'sprinkler']).optional(),
  soilType: z.string().trim().max(80).optional(),
  historicalYield: z.coerce.number().finite().min(0).max(2000).optional(),
  expectedPrice: z.coerce.number().finite().min(0).nullable().optional(),
  priceSource: z.enum(['user_input', 'market_reference', 'unspecified']).optional(),
  investmentCost: z.coerce.number().finite().min(0).nullable().optional(),
  region: z.string().trim().optional(),
  language: z.enum(['en', 'hi', 'mr']).optional(),
  save: z.boolean().optional(),
});

// POST /api/yield/estimate
router.post('/estimate', authMiddleware, async (req, res, next) => {
  try {
    const data = yieldSchema.parse(req.body || {});
    const unit = data.areaUnit || 'acres';
    const areaAcres = convertToAcres(data.farmSize, unit);
    const userLang = data.language || req.user.language || 'en';

    // Pull connected farm snapshot (soil, fertilizer, irrigation, pest logs) for transparent context
    const snapshot = data.farmId ? await buildFarmContextSnapshot(req.user.userId, data.farmId).catch(() => null) : null;

    const estimate = await getYieldEstimate(
      { ...data, farmSize: areaAcres },
      userLang
    );

    const priceSource = data.expectedPrice != null && data.expectedPrice > 0
      ? data.priceSource || 'user_input'
      : 'unspecified';

    const assumptions = [
      `Directly modeled inputs: crop (${data.crop}) and area (${areaAcres.toFixed(2)} acres, converted from ${data.farmSize} ${unit}).`,
      data.expectedPrice != null && data.expectedPrice > 0
        ? `Expected price ₹${data.expectedPrice}/q (${priceSource === 'market_reference' ? 'selected market reference' : 'user-entered'}).`
        : 'No market price entered — revenue/ROI left blank rather than using an arbitrary default price.',
      data.investmentCost != null
        ? `Investment cost entered by user: ₹${data.investmentCost.toLocaleString('en-IN')}.`
        : 'No investment cost entered — using baseline regional cost heuristic per acre.',
      snapshot
        ? `Connected farm context logged (not yet weighted in baseline formula): ${snapshot.latestSoil ? 'Soil record' : 'No soil record'}, ${snapshot.fertilizerCount} fertilizer log(s), ${snapshot.irrigationCount} irrigation log(s), ${snapshot.pestObservationCount} pest report(s).`
        : 'Context-only fields (season, sowing date, irrigation, historical yield) are saved for review but not yet statistically weighted in yield-roi-v2.',
    ];

    const limitations =
      'This is a heuristic planning estimate (±15% baseline band) using regional crop averages — NOT a guaranteed harvest outcome or trained ML prediction. Soil, fertilizer, irrigation, weather, and pest records are linked as review context; higher fertilizer input does not automatically guarantee higher yield.';

    const enriched = {
      ...estimate,
      calculatedAt: new Date().toISOString(),
      inputSummary: {
        crop: data.crop,
        area: data.farmSize,
        areaUnit: unit,
        areaAcres: Number(areaAcres.toFixed(2)),
        region: data.region || 'India',
        season: data.season || snapshot?.farm?.season || null,
        irrigationType: data.irrigationType || snapshot?.farm?.irrigationType || null,
        soilType: data.soilType || snapshot?.farm?.soilType || null,
        sowingDate: data.sowingDate || snapshot?.farm?.sowingDate || null,
        expectedPrice: data.expectedPrice ?? null,
        priceSource,
        investmentCost: data.investmentCost ?? estimate.mlAnalysis?.investmentCostInr ?? null,
        linkedRecords: snapshot
          ? {
              soilTestDate: snapshot.latestSoil?.testDate || null,
              fertilizerCount: snapshot.fertilizerCount,
              irrigationCount: snapshot.irrigationCount,
              pestObservationCount: snapshot.pestObservationCount,
            }
          : null,
      },
      assumptions,
      limitations,
    };

    let savedRecord = null;
    if (data.save) {
      const ml = estimate.mlAnalysis || {};
      savedRecord = await prisma.$transaction(async (tx) => {
        // Preserve previous estimates as historical (never silently overwrite!)
        if (data.farmId) {
          await tx.yieldEstimate.updateMany({
            where: { userId: req.user.userId, farmId: data.farmId, isHistorical: false },
            data: { isHistorical: true },
          });
        }
        const created = await tx.yieldEstimate.create({
          data: {
            userId: req.user.userId,
            farmId: data.farmId || null,
            cropCycleId: snapshot?.activeCycle?.id || null,
            crop: data.crop,
            area: data.farmSize,
            areaUnit: unit,
            region: data.region || null,
            season: data.season || snapshot?.farm?.season || null,
            sowingDate: data.sowingDate || snapshot?.farm?.sowingDate || null,
            irrigationType: data.irrigationType || snapshot?.farm?.irrigationType || null,
            soilType: data.soilType || snapshot?.farm?.soilType || null,
            historicalYield: data.historicalYield ?? null,
            expectedPrice: data.expectedPrice ?? null,
            priceSource,
            investmentCost: ml.investmentCostInr ?? data.investmentCost ?? null,
            estimatedLow: ml.yieldRangeQuintals?.low ?? 0,
            estimatedExpected: ml.yieldRangeQuintals?.expected ?? 0,
            estimatedHigh: ml.yieldRangeQuintals?.high ?? 0,
            unit: 'Quintals',
            grossIncomeInr: ml.grossIncomeInr ?? null,
            netProfitInr: ml.netProfitInr ?? null,
            roiPercent: ml.roiPercent ?? null,
            breakEvenPrice: ml.breakEvenPricePerQuintal ?? null,
            modelVersion: ml.modelVersion || 'yield-roi-v2',
            assumptions: JSON.stringify(assumptions),
            limitations,
            inputSnapshot: snapshot ? JSON.stringify(enriched.inputSummary) : null,
            isHistorical: false,
            needsRecalculation: false,
          },
        });
        await recordFarmActivity({
          tx,
          userId: req.user.userId,
          farmId: data.farmId || null,
          module: 'yield',
          action: 'recalculated',
          summary: `Yield estimate saved for ${data.crop}: ${created.estimatedLow}–${created.estimatedHigh} Quintals`,
          entityType: 'yield_estimate',
          entityId: created.id,
        });
        return created;
      });
      await trackEvent({ userId: req.user.userId, eventType: 'yield_recalculated', feature: 'yield_estimator', crop: data.crop });
    }

    try {
      await prisma.advisoryHistory.create({
        data: {
          userId: req.user.userId,
          type: 'yield',
          input: JSON.stringify(data),
          output: JSON.stringify(enriched),
          provider: estimate._provider || null,
        },
      });
    } catch {
      // Non-fatal
    }

    await trackEvent({ userId: req.user.userId, eventType: 'feature_used', feature: 'yield_estimator', crop: data.crop });
    res.json({ success: true, estimate: enriched, saved: savedRecord });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return res.status(400).json({ error: err.issues[0]?.message || 'Missing or invalid crop or farmSize', details: err.issues });
    }
    next(err);
  }
});

// GET /api/yield/history
router.get('/history', authMiddleware, async (req, res, next) => {
  try {
    const records = await prisma.yieldEstimate.findMany({
      where: { userId: req.user.userId },
      include: { farm: { select: { id: true, name: true } } },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
    res.json({ estimates: records });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/yield/:id
router.delete('/:id', authMiddleware, async (req, res, next) => {
  try {
    const existing = await prisma.yieldEstimate.findFirst({
      where: { id: req.params.id, userId: req.user.userId },
    });
    if (!existing) return res.status(404).json({ error: 'Estimate not found' });
    await prisma.yieldEstimate.delete({ where: { id: existing.id } });
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
