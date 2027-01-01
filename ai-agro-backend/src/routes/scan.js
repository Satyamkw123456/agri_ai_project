const express = require('express');
const multer = require('multer');
const { z } = require('zod');
const { prisma } = require('../lib/prisma');
const { authMiddleware } = require('../middleware/auth');
const { uploadImage, resolveImageUrl, deleteLocalFileIfPresent, ALLOWED_IMAGE_MIME_TYPES } = require('../lib/storage');
const { detectDisease } = require('../services/aiService');
const { trackEvent } = require('../lib/telemetry');

const router = express.Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (ALLOWED_IMAGE_MIME_TYPES.has(file.mimetype)) {
      cb(null, true);
    } else {
      const err = new Error('Only JPEG, PNG, and WebP images are allowed');
      err.status = 400;
      cb(err);
    }
  },
});

function safeParseJson(str) {
  if (!str) return null;
  try {
    return JSON.parse(str);
  } catch {
    return null;
  }
}

// POST /api/scan/detect — Upload + Vision AI disease detection + persistence
router.post('/detect', authMiddleware, upload.single('image'), async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'Image file required' });
    }

    const cropType = String(req.body.cropType || 'Unknown').trim().slice(0, 80) || 'Unknown';
    const stage1Hint = req.body.stage1Hint ? String(req.body.stage1Hint).trim().slice(0, 120) : null;
    const notes = req.body.notes ? String(req.body.notes).trim().slice(0, 500) : null;
    const farmId = req.body.farmId ? String(req.body.farmId).trim() : null;

    if (farmId) {
      const farm = await prisma.farm.findFirst({ where: { id: farmId, userId: req.user.userId } });
      if (!farm) {
        return res.status(404).json({ error: 'Selected farm not found for your account' });
      }
    }

    const uploaded = await uploadImage({
      buffer: req.file.buffer,
      mimetype: req.file.mimetype,
      size: req.file.size,
      folder: 'scans',
    });

    const startMs = Date.now();
    let aiResult;
    try {
      aiResult = await detectDisease(req.file.buffer, req.file.mimetype, cropType, stage1Hint);
    } catch (aiError) {
      const scan = await prisma.scan.create({
        data: {
          userId: req.user.userId,
          farmId,
          imageUrl: uploaded.driver === 's3' ? uploaded.key : uploaded.url,
          cropType,
          diseaseName: 'Analysis Unavailable',
          confidence: null,
          severity: 'Unknown',
          status: 'failed',
          notes,
          treatment: JSON.stringify({ error: 'Vision AI provider could not process this image right now.' }),
        },
      });
      await trackEvent({
        userId: req.user.userId,
        eventType: 'scan_failed',
        feature: 'crop_ai',
        crop: cropType,
        latencyMs: Date.now() - startMs,
      });
      return res.status(503).json({
        error: 'Vision AI provider is currently unavailable. Your image was saved so you can retry or consult an expert.',
        details: aiError.message,
        scanId: scan.id,
        imageUrl: uploaded.url,
        status: 'failed',
      });
    }

    // Only record meaningful numeric confidence when actually provided by model
    const rawConf = aiResult.confidence;
    const confidence =
      rawConf !== undefined && rawConf !== null && rawConf !== '' && Number.isFinite(Number(rawConf))
        ? Math.max(0, Math.min(100, Number(rawConf)))
        : null;

    const scan = await prisma.scan.create({
      data: {
        userId: req.user.userId,
        farmId,
        imageUrl: uploaded.driver === 's3' ? uploaded.key : uploaded.url,
        cropType: aiResult.cropType || cropType,
        diseaseName: aiResult.disease || 'Unknown',
        confidence,
        severity: aiResult.severity || 'Unknown',
        status: 'completed',
        modelVersion: aiResult._modelVersion || 'vision-v1',
        provider: aiResult._provider || null,
        notes,
        treatment: JSON.stringify(aiResult.treatment || null),
        rawResponse: JSON.stringify(aiResult),
      },
    });

    await trackEvent({
      userId: req.user.userId,
      eventType: 'scan_completed',
      feature: 'crop_ai',
      crop: scan.cropType,
      latencyMs: Date.now() - startMs,
    });

    res.json({
      success: true,
      scan: {
        id: scan.id,
        farmId: scan.farmId,
        ...aiResult,
        confidence,
        status: scan.status,
        reviewStatus: scan.reviewStatus,
        provider: scan.provider,
        modelVersion: scan.modelVersion,
        disclaimer:
          'AI predictions are preliminary screening guidance only and not a confirmed agronomic diagnosis. Consult a local KVK or qualified agronomist before applying consequential treatments.',
        imageUrl: uploaded.url,
        createdAt: scan.createdAt,
      },
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/scan/history — Searchable, filterable, paginated history
router.get('/history', authMiddleware, async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 20));
    const skip = (page - 1) * limit;

    const search = req.query.search ? String(req.query.search).trim() : '';
    const crop = req.query.crop ? String(req.query.crop).trim() : '';
    const status = req.query.status ? String(req.query.status).trim() : '';
    const farmId = req.query.farmId ? String(req.query.farmId).trim() : '';
    const from = req.query.from ? new Date(String(req.query.from)) : null;
    const to = req.query.to ? new Date(String(req.query.to)) : null;

    const where = {
      userId: req.user.userId,
      ...(crop && { cropType: { equals: crop, mode: 'insensitive' } }),
      ...(status && { status }),
      ...(farmId && { farmId }),
      ...(search && {
        OR: [
          { diseaseName: { contains: search, mode: 'insensitive' } },
          { cropType: { contains: search, mode: 'insensitive' } },
          { notes: { contains: search, mode: 'insensitive' } },
        ],
      }),
      ...((from && !Number.isNaN(from.getTime())) || (to && !Number.isNaN(to.getTime()))
        ? {
            createdAt: {
              ...(from && !Number.isNaN(from.getTime()) && { gte: from }),
              ...(to && !Number.isNaN(to.getTime()) && { lte: new Date(to.setHours(23, 59, 59, 999)) }),
            },
          }
        : {}),
    };

    const [scans, total] = await Promise.all([
      prisma.scan.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
        include: { farm: { select: { id: true, name: true } } },
      }),
      prisma.scan.count({ where }),
    ]);

    const enrichedScans = await Promise.all(
      scans.map(async (s) => ({
        ...s,
        imageUrl: await resolveImageUrl(s.imageUrl),
        treatment: safeParseJson(s.treatment),
      }))
    );

    res.json({
      scans: enrichedScans,
      pagination: { page, limit, total, pages: Math.max(1, Math.ceil(total / limit)) },
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/scan/:id
router.get('/:id', authMiddleware, async (req, res, next) => {
  try {
    const scan = await prisma.scan.findFirst({
      where: { id: req.params.id, userId: req.user.userId },
      include: { farm: { select: { id: true, name: true, cropType: true } } },
    });
    if (!scan) {
      return res.status(404).json({ error: 'Scan not found' });
    }

    res.json({
      ...scan,
      imageUrl: await resolveImageUrl(scan.imageUrl),
      treatment: safeParseJson(scan.treatment),
      rawResponse: safeParseJson(scan.rawResponse),
    });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/scan/:id/feedback
const feedbackSchema = z.object({
  feedback: z.enum(['helpful', 'inaccurate']),
  notes: z.string().trim().max(500).optional(),
});

router.patch('/:id/feedback', authMiddleware, async (req, res, next) => {
  try {
    const parsed = feedbackSchema.parse(req.body || {});
    const existing = await prisma.scan.findFirst({
      where: { id: req.params.id, userId: req.user.userId },
    });
    if (!existing) return res.status(404).json({ error: 'Scan not found' });

    const updated = await prisma.scan.update({
      where: { id: existing.id },
      data: {
        userFeedback: parsed.feedback,
        ...(parsed.notes !== undefined && { notes: parsed.notes }),
      },
    });
    res.json({ success: true, scan: updated });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return res.status(400).json({ error: err.issues[0]?.message || 'Invalid feedback' });
    }
    next(err);
  }
});

// DELETE /api/scan/:id
router.delete('/:id', authMiddleware, async (req, res, next) => {
  try {
    const scan = await prisma.scan.findFirst({
      where: { id: req.params.id, userId: req.user.userId },
    });
    if (!scan) {
      return res.status(404).json({ error: 'Scan not found' });
    }
    await prisma.scan.delete({ where: { id: scan.id } });
    if (scan.imageUrl && scan.imageUrl.startsWith('/uploads/')) {
      deleteLocalFileIfPresent(scan.imageUrl);
    }
    res.json({ success: true, message: 'Scan deleted' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
