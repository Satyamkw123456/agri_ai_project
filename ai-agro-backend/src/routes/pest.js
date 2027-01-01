const express = require('express');
const multer = require('multer');
const { z } = require('zod');
const { prisma } = require('../lib/prisma');
const { authMiddleware } = require('../middleware/auth');
const { uploadImage, resolveImageUrl, ALLOWED_IMAGE_MIME_TYPES } = require('../lib/storage');
const { getPestRiskPrediction } = require('../services/aiService');
const { trackEvent } = require('../lib/telemetry');

const router = express.Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (ALLOWED_IMAGE_MIME_TYPES.has(file.mimetype)) cb(null, true);
    else cb(Object.assign(new Error('Only JPEG, PNG, and WebP images are allowed'), { status: 400 }));
  },
});

const pestSchema = z.object({
  temperature: z.coerce.number().finite().min(-20).max(65),
  humidity: z.coerce.number().finite().min(0).max(100),
  rainfall: z.coerce.number().finite().min(0).max(1000).optional(),
  crop: z.string().trim().min(1, 'Crop is required'),
  growthStage: z.string().trim().optional(),
  language: z.enum(['en', 'hi', 'mr']).optional(),
});

const observationSchema = z.object({
  farmId: z.string().trim().nullable().optional(),
  crop: z.string().trim().min(1, 'Crop is required').max(80),
  pestName: z.string().trim().min(1, 'Observed pest or symptom is required').max(150),
  severity: z.enum(['low', 'medium', 'high', 'critical']).optional(),
  description: z.string().trim().max(1000).optional(),
  locationLabel: z.string().trim().max(200).optional(),
  observedAt: z.string().trim().optional(),
});

// POST /api/pest/predict — Epidemiological weather-based pest risk scoring
router.post('/predict', authMiddleware, async (req, res, next) => {
  try {
    const data = pestSchema.parse(req.body || {});
    const weatherData = {
      temperature: data.temperature,
      humidity: data.humidity,
      rainfall: data.rainfall ?? 0,
    };
    const userLang = data.language || req.user.language || 'en';
    const prediction = await getPestRiskPrediction(
      weatherData,
      data.crop,
      data.growthStage || 'Vegetative',
      userLang
    );

    try {
      await prisma.advisoryHistory.create({
        data: {
          userId: req.user.userId,
          type: 'pest',
          input: JSON.stringify(data),
          output: JSON.stringify(prediction),
          provider: prediction._provider || null,
        },
      });
    } catch {
      // Non-fatal
    }

    await trackEvent({ userId: req.user.userId, eventType: 'feature_used', feature: 'pest_risk', crop: data.crop });
    res.json({
      success: true,
      prediction: {
        ...prediction,
        disclaimer:
          'Modeled weather risk estimate only — not confirmation of a pest outbreak. Conduct physical field scouting and consult your local KVK before spraying.',
      },
    });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return res.status(400).json({ error: err.issues[0]?.message || 'Missing or invalid weather or crop data', details: err.issues });
    }
    next(err);
  }
});

// GET /api/pest/observations — Farmer's own observations + verified notices
router.get('/observations', authMiddleware, async (req, res, next) => {
  try {
    const observations = await prisma.pestObservation.findMany({
      where: { userId: req.user.userId },
      include: { farm: { select: { id: true, name: true } } },
      orderBy: { observedAt: 'desc' },
      take: 100,
    });
    const enriched = await Promise.all(
      observations.map(async (o) => ({
        ...o,
        imageUrl: await resolveImageUrl(o.imageUrl),
      }))
    );
    res.json({ observations: enriched });
  } catch (err) {
    next(err);
  }
});

// POST /api/pest/observations — Log user-reported observation (always tagged user_report / unreviewed)
router.post('/observations', authMiddleware, upload.single('image'), async (req, res, next) => {
  try {
    const parsed = observationSchema.parse(req.body || {});
    let imageUrl = null;
    if (req.file) {
      const uploaded = await uploadImage({
        buffer: req.file.buffer,
        mimetype: req.file.mimetype,
        size: req.file.size,
        folder: 'pests',
      });
      imageUrl = uploaded.driver === 's3' ? uploaded.key : uploaded.url;
    }

    if (parsed.farmId) {
      const farm = await prisma.farm.findFirst({ where: { id: parsed.farmId, userId: req.user.userId } });
      if (!farm) return res.status(404).json({ error: 'Selected farm not found' });
    }

    const obs = await prisma.pestObservation.create({
      data: {
        userId: req.user.userId,
        farmId: parsed.farmId || null,
        crop: parsed.crop,
        pestName: parsed.pestName,
        observationType: 'user_report',
        severity: parsed.severity || 'medium',
        description: parsed.description || null,
        imageUrl,
        locationLabel: parsed.locationLabel || null,
        observedAt: parsed.observedAt ? new Date(parsed.observedAt) : new Date(),
        status: 'open',
        reviewStatus: 'unreviewed',
      },
    });
    res.status(201).json({ success: true, observation: { ...obs, imageUrl: await resolveImageUrl(obs.imageUrl) } });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return res.status(400).json({ error: err.issues[0]?.message || 'Invalid observation data' });
    }
    next(err);
  }
});

// PATCH /api/pest/observations/:id
router.patch('/observations/:id', authMiddleware, async (req, res, next) => {
  try {
    const existing = await prisma.pestObservation.findFirst({
      where: { id: req.params.id, userId: req.user.userId },
    });
    if (!existing) return res.status(404).json({ error: 'Observation not found' });

    const status = ['open', 'monitoring', 'resolved'].includes(req.body?.status) ? req.body.status : existing.status;
    const updated = await prisma.pestObservation.update({
      where: { id: existing.id },
      data: { status },
    });
    res.json({ success: true, observation: updated });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/pest/observations/:id
router.delete('/observations/:id', authMiddleware, async (req, res, next) => {
  try {
    const existing = await prisma.pestObservation.findFirst({
      where: { id: req.params.id, userId: req.user.userId },
    });
    if (!existing) return res.status(404).json({ error: 'Observation not found' });
    await prisma.pestObservation.delete({ where: { id: existing.id } });
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
