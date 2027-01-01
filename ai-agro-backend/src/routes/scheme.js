const express = require('express');
const { z } = require('zod');
const { prisma } = require('../lib/prisma');
const { authMiddleware } = require('../middleware/auth');
const { getGovernmentSchemes } = require('../services/aiService');
const { trackEvent } = require('../lib/telemetry');

const router = express.Router();

const schemeSchema = z.object({
  state: z.string().trim().min(1, 'State is required'),
  farmSize: z.coerce.number().finite().min(0),
  crop: z.string().trim().optional(),
  category: z.string().trim().optional(),
  gender: z.string().trim().optional(),
  language: z.enum(['en', 'hi', 'mr']).optional(),
});

// GET /api/scheme/list — Published curated schemes from database
router.get('/list', async (req, res, next) => {
  try {
    const { search, scope, state, crop } = req.query;
    const where = {
      status: 'published',
      ...(scope && scope !== 'all' && { scope: String(scope) }),
      ...(state && state !== 'ALL' && {
        OR: [
          { scope: 'national' },
          { state: { contains: String(state).trim(), mode: 'insensitive' } },
        ],
      }),
      ...(crop && { cropCategories: { contains: String(crop).trim(), mode: 'insensitive' } }),
    };

    const schemes = await prisma.governmentScheme.findMany({
      where,
      orderBy: [{ scope: 'asc' }, { updatedAt: 'desc' }],
      take: 100,
    });

    const filtered = search
      ? schemes.filter((s) => {
          const q = String(search).toLowerCase();
          return (
            s.name.toLowerCase().includes(q) ||
            s.description.toLowerCase().includes(q) ||
            (s.eligibilitySummary || '').toLowerCase().includes(q)
          );
        })
      : schemes;

    res.json({ schemes: filtered });
  } catch (err) {
    next(err);
  }
});

// POST /api/scheme/find — AI-assisted eligibility matching (clearly labeled for official verification)
router.post('/find', authMiddleware, async (req, res, next) => {
  try {
    const data = schemeSchema.parse(req.body || {});
    const userLang = data.language || req.user.language || 'en';
    const result = await getGovernmentSchemes(data, userLang);

    try {
      await prisma.advisoryHistory.create({
        data: {
          userId: req.user.userId,
          type: 'scheme',
          input: JSON.stringify(data),
          output: JSON.stringify(result),
          provider: result._provider || null,
        },
      });
    } catch {
      // Non-fatal
    }

    await trackEvent({ userId: req.user.userId, eventType: 'feature_used', feature: 'schemes_finder' });

    res.json({
      success: true,
      schemes: (result.schemes || []).map((s) => ({
        ...s,
        needsOfficialVerification: true,
      })),
      disclaimer:
        'Scheme eligibility rules, amounts, and deadlines change frequently. Always verify officially on pmkisan.gov.in, pmfby.gov.in, or your local CSC/agriculture office before applying.',
      _provider: result._provider,
    });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return res.status(400).json({ error: err.issues[0]?.message || 'Missing or invalid state or farmSize', details: err.issues });
    }
    next(err);
  }
});

module.exports = router;
