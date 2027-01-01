const express = require('express');
const { z } = require('zod');
const { prisma } = require('../lib/prisma');
const { authMiddleware } = require('../middleware/auth');
const { getFertilizerRecommendation } = require('../services/aiService');
const { trackEvent } = require('../lib/telemetry');

const router = express.Router();

const fertilizerSchema = z.object({
  nitrogen: z.coerce.number().finite().min(0).max(1000),
  phosphorus: z.coerce.number().finite().min(0).max(1000),
  potassium: z.coerce.number().finite().min(0).max(1000),
  ph: z.coerce.number().finite().min(0).max(14),
  soilType: z.string().trim().optional(),
  crop: z.string().trim().min(1, 'Crop is required'),
  growthStage: z.string().trim().optional(),
  area: z.coerce.number().finite().positive().optional(),
  areaUnit: z.enum(['acres', 'hectares', 'guntha']).optional(),
  farmId: z.string().trim().nullable().optional(),
  language: z.enum(['en', 'hi', 'mr']).optional(),
  save: z.boolean().optional(),
});

// POST /api/fertilizer/recommend
router.post('/recommend', authMiddleware, async (req, res, next) => {
  try {
    const data = fertilizerSchema.parse(req.body || {});
    const soilData = {
      nitrogen: data.nitrogen,
      phosphorus: data.phosphorus,
      potassium: data.potassium,
      ph: data.ph,
      soilType: data.soilType || 'Unknown',
    };
    const userLang = data.language || req.user.language || 'en';
    const recommendation = await getFertilizerRecommendation(
      soilData,
      data.crop,
      data.growthStage || 'Pre-sowing',
      userLang
    );

    const enriched = {
      ...recommendation,
      assumptions: [
        'Input units interpreted as kg/ha for available N, P, K (standard Soil Health Card basis).',
        'Indicative subsidized product ratios: Urea (46-0-0), DAP (18-46-0), MOP (0-0-60).',
        'Verify final application rates with your local Krishi Vigyan Kendra (KVK) or certified soil lab report.',
      ],
    };

    let savedPlan = null;
    if (data.save) {
      savedPlan = await prisma.fertilizerPlan.create({
        data: {
          userId: req.user.userId,
          farmId: data.farmId || null,
          crop: data.crop,
          soilType: soilData.soilType,
          growthStage: data.growthStage || 'Pre-sowing',
          area: data.area || 1,
          areaUnit: data.areaUnit || 'acres',
          nitrogen: data.nitrogen,
          phosphorus: data.phosphorus,
          potassium: data.potassium,
          ph: data.ph,
          recommendation: JSON.stringify(enriched),
          deficiencyScore: recommendation.mlAnalysis?.deficiencyScore ?? null,
          modelVersion: recommendation.mlAnalysis?.modelVersion || 'npk-agronomy-v1',
        },
      });
    }

    try {
      await prisma.advisoryHistory.create({
        data: {
          userId: req.user.userId,
          type: 'fertilizer',
          input: JSON.stringify(data),
          output: JSON.stringify(enriched),
          provider: recommendation._provider || null,
        },
      });
    } catch {
      // Non-fatal
    }

    await trackEvent({ userId: req.user.userId, eventType: 'feature_used', feature: 'fertilizer_plan', crop: data.crop });
    res.json({ success: true, recommendation: enriched, saved: savedPlan });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return res.status(400).json({ error: err.issues[0]?.message || 'Missing or invalid soil or crop data', details: err.issues });
    }
    next(err);
  }
});

// GET /api/fertilizer/history
router.get('/history', authMiddleware, async (req, res, next) => {
  try {
    const plans = await prisma.fertilizerPlan.findMany({
      where: { userId: req.user.userId },
      include: { farm: { select: { id: true, name: true } } },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
    res.json({
      plans: plans.map((p) => ({
        ...p,
        recommendation: (() => {
          try {
            return JSON.parse(p.recommendation);
          } catch {
            return null;
          }
        })(),
      })),
    });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/fertilizer/:id
router.delete('/:id', authMiddleware, async (req, res, next) => {
  try {
    const existing = await prisma.fertilizerPlan.findFirst({
      where: { id: req.params.id, userId: req.user.userId },
    });
    if (!existing) return res.status(404).json({ error: 'Plan not found' });
    await prisma.fertilizerPlan.delete({ where: { id: existing.id } });
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
