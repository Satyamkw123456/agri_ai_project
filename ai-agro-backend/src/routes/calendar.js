const express = require('express');
const { z } = require('zod');
const { prisma } = require('../lib/prisma');
const { authMiddleware } = require('../middleware/auth');
const { getCropCalendar } = require('../services/aiService');
const { parseVoiceCalendarTask } = require('../services/voiceCalendarParser');
const { recordFarmActivity } = require('../services/farmSyncService');
const { trackEvent } = require('../lib/telemetry');

const router = express.Router();

const generateSchema = z.object({
  crop: z.string().trim().min(1, 'Crop is required'),
  sowingDate: z.string().trim().min(4, 'Sowing date is required'),
  region: z.string().trim().min(1, 'Region is required'),
  language: z.enum(['en', 'hi', 'mr']).optional(),
});

const eventSchema = z.object({
  title: z.string().trim().min(1, 'Title is required').max(150),
  farmId: z.string().trim().nullable().optional(),
  crop: z.string().trim().max(80).nullable().optional(),
  activityType: z
    .enum(['sowing', 'irrigation', 'soil_test', 'fertilizer', 'inspection', 'harvest', 'other'])
    .optional(),
  description: z.string().trim().max(1000).nullable().optional(),
  startAt: z.string().trim().min(4, 'Start date/time is required'),
  endAt: z.string().trim().nullable().optional(),
  allDay: z.boolean().optional(),
  status: z.enum(['pending', 'completed', 'cancelled']).optional(),
  reminderMinutes: z.number().int().min(0).max(10080).nullable().optional(),
  isAiSuggested: z.boolean().optional(),
  source: z.enum(['manual', 'voice', 'ai_suggested', 'fertilizer_sync']).optional(),
  recurrence: z.enum(['none', 'daily', 'weekly', 'monthly']).optional(),
  timezone: z.string().trim().max(64).optional(),
  clientMutationId: z.string().trim().max(120).optional(),
});

const eventUpdateSchema = eventSchema.partial();

// POST /api/calendar/generate — Generate suggested crop lifecycle phases (review before saving)
router.post('/generate', authMiddleware, async (req, res, next) => {
  try {
    const data = generateSchema.parse(req.body || {});
    const userLang = data.language || req.user.language || 'en';
    const calendar = await getCropCalendar(data.crop, data.sowingDate, data.region, userLang);

    try {
      await prisma.advisoryHistory.create({
        data: {
          userId: req.user.userId,
          type: 'calendar',
          input: JSON.stringify(data),
          output: JSON.stringify(calendar),
          provider: calendar._provider || null,
        },
      });
    } catch {
      // Non-fatal
    }

    await trackEvent({ userId: req.user.userId, eventType: 'feature_used', feature: 'calendar_generate', crop: data.crop });

    res.json({
      success: true,
      calendar: {
        ...calendar,
        isSuggestion: true,
        disclaimer: 'Suggested schedule based on standard crop duration. Review and adjust dates for your local conditions before saving.',
      },
    });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return res.status(400).json({ error: 'Missing required crop, sowingDate, or region', details: err.issues });
    }
    next(err);
  }
});

// GET /api/calendar/events — List persisted farmer events
router.get('/events', authMiddleware, async (req, res, next) => {
  try {
    const { farmId, crop, activityType, status, from, to } = req.query;
    const where = {
      userId: req.user.userId,
      ...(farmId && { farmId: String(farmId) }),
      ...(crop && { crop: { contains: String(crop).trim(), mode: 'insensitive' } }),
      ...(activityType && { activityType: String(activityType) }),
      ...(status && { status: String(status) }),
    };
    if (from || to) {
      where.startAt = {};
      if (from) {
        const d = new Date(String(from));
        if (!Number.isNaN(d.getTime())) where.startAt.gte = d;
      }
      if (to) {
        const d = new Date(String(to));
        if (!Number.isNaN(d.getTime())) where.startAt.lte = d;
      }
    }

    const events = await prisma.calendarEvent.findMany({
      where,
      include: { farm: { select: { id: true, name: true, cropType: true } } },
      orderBy: { startAt: 'asc' },
      take: 300,
    });
    res.json({ events });
  } catch (err) {
    next(err);
  }
});

// POST /api/calendar/parse-voice — Parse speech transcript (EN/HI/MR) into editable preview with duplicate check
router.post('/parse-voice', authMiddleware, async (req, res, next) => {
  try {
    const transcript = String(req.body?.transcript || '').trim();
    const language = req.body?.language || req.user.language || 'en';
    if (!transcript) {
      await trackEvent({ userId: req.user.userId, eventType: 'voice_failed', feature: 'calendar_voice' });
      return res.status(400).json({ error: 'Transcript text is required' });
    }

    const farms = await prisma.farm.findMany({
      where: { userId: req.user.userId, status: 'active' },
      select: { id: true, name: true, cropType: true },
    });

    const parsed = parseVoiceCalendarTask(transcript, { preferredLang: language, farms });

    // Check potential duplicate task on the same day + activity type
    const dayStart = new Date(`${parsed.date}T00:00:00+05:30`);
    const dayEnd = new Date(`${parsed.date}T23:59:59+05:30`);
    const existingSameDay = await prisma.calendarEvent.findMany({
      where: {
        userId: req.user.userId,
        activityType: parsed.activityType,
        status: 'pending',
        startAt: { gte: dayStart, lte: dayEnd },
      },
      select: { id: true, title: true, startAt: true },
      take: 5,
    });

    await trackEvent({
      userId: req.user.userId,
      eventType: 'feature_used',
      feature: 'calendar_voice_parse',
      crop: parsed.crop || null,
    });

    res.json({
      success: true,
      preview: parsed,
      possibleDuplicates: existingSameDay,
      requiresConfirmation: true,
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/calendar/events — Create persisted calendar event (idempotent for offline sync)
router.post('/events', authMiddleware, async (req, res, next) => {
  try {
    const parsed = eventSchema.parse(req.body || {});
    if (parsed.clientMutationId) {
      const existing = await prisma.calendarEvent.findUnique({ where: { clientMutationId: parsed.clientMutationId } });
      if (existing && existing.userId === req.user.userId) {
        return res.json({ success: true, deduplicated: true, event: existing });
      }
    }

    const startAt = new Date(parsed.startAt);
    if (Number.isNaN(startAt.getTime())) {
      return res.status(400).json({ error: 'Invalid startAt date' });
    }
    const endAt = parsed.endAt ? new Date(parsed.endAt) : null;
    if (endAt && Number.isNaN(endAt.getTime())) {
      return res.status(400).json({ error: 'Invalid endAt date' });
    }

    if (parsed.farmId) {
      const farm = await prisma.farm.findFirst({ where: { id: parsed.farmId, userId: req.user.userId } });
      if (!farm) return res.status(404).json({ error: 'Selected farm not found' });
    }

    // Prevent exact accidental duplicate submissions within 2 minutes unless explicit clientMutationId differs
    const recentDup = await prisma.calendarEvent.findFirst({
      where: {
        userId: req.user.userId,
        title: parsed.title,
        activityType: parsed.activityType || 'other',
        startAt,
        createdAt: { gte: new Date(Date.now() - 2 * 60 * 1000) },
      },
    });
    if (recentDup) {
      return res.status(409).json({
        error: 'A matching task for the same date and time was just added. Please confirm if you meant to add a duplicate.',
        existingEvent: recentDup,
      });
    }

    const event = await prisma.calendarEvent.create({
      data: {
        userId: req.user.userId,
        farmId: parsed.farmId || null,
        title: parsed.title,
        crop: parsed.crop || null,
        activityType: parsed.activityType || 'other',
        description: parsed.description || null,
        startAt,
        endAt,
        allDay: parsed.allDay ?? true,
        status: parsed.status || 'pending',
        reminderMinutes: parsed.reminderMinutes ?? null,
        isAiSuggested: parsed.isAiSuggested ?? false,
        source: parsed.source || (parsed.isAiSuggested ? 'ai_suggested' : 'manual'),
        recurrence: parsed.recurrence || 'none',
        timezone: parsed.timezone || 'Asia/Kolkata',
        clientMutationId: parsed.clientMutationId || null,
      },
      include: { farm: { select: { id: true, name: true } } },
    });

    await recordFarmActivity({
      userId: req.user.userId,
      farmId: event.farmId,
      module: 'calendar',
      action: 'created',
      summary: `Calendar task added${event.source === 'voice' ? ' (by voice)' : ''}: ${event.title}`,
      entityType: 'calendar_event',
      entityId: event.id,
    }).catch(() => {});

    await trackEvent({ userId: req.user.userId, eventType: 'feature_used', feature: 'calendar_create', crop: event.crop });
    res.status(201).json({ success: true, event });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return res.status(400).json({ error: err.issues[0]?.message || 'Invalid event input', details: err.issues });
    }
    next(err);
  }
});

// PATCH /api/calendar/events/:id
router.patch('/events/:id', authMiddleware, async (req, res, next) => {
  try {
    const existing = await prisma.calendarEvent.findFirst({
      where: { id: req.params.id, userId: req.user.userId },
    });
    if (!existing) return res.status(404).json({ error: 'Event not found' });

    const parsed = eventUpdateSchema.parse(req.body || {});
    const data = {};
    if (parsed.title !== undefined) data.title = parsed.title;
    if (parsed.farmId !== undefined) data.farmId = parsed.farmId;
    if (parsed.crop !== undefined) data.crop = parsed.crop;
    if (parsed.activityType !== undefined) data.activityType = parsed.activityType;
    if (parsed.description !== undefined) data.description = parsed.description;
    if (parsed.allDay !== undefined) data.allDay = parsed.allDay;
    if (parsed.status !== undefined) data.status = parsed.status;
    if (parsed.reminderMinutes !== undefined) data.reminderMinutes = parsed.reminderMinutes;
    if (parsed.recurrence !== undefined) data.recurrence = parsed.recurrence;
    if (parsed.startAt !== undefined) {
      const d = new Date(parsed.startAt);
      if (Number.isNaN(d.getTime())) return res.status(400).json({ error: 'Invalid startAt date' });
      data.startAt = d;
    }
    if (parsed.endAt !== undefined) {
      data.endAt = parsed.endAt ? new Date(parsed.endAt) : null;
    }

    const updated = await prisma.calendarEvent.update({
      where: { id: existing.id },
      data,
      include: { farm: { select: { id: true, name: true } } },
    });
    res.json({ success: true, event: updated });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return res.status(400).json({ error: err.issues[0]?.message || 'Invalid update input' });
    }
    next(err);
  }
});

// DELETE /api/calendar/events/:id
router.delete('/events/:id', authMiddleware, async (req, res, next) => {
  try {
    const existing = await prisma.calendarEvent.findFirst({
      where: { id: req.params.id, userId: req.user.userId },
    });
    if (!existing) return res.status(404).json({ error: 'Event not found' });

    await prisma.calendarEvent.delete({ where: { id: existing.id } });
    res.json({ success: true, message: 'Event deleted' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
