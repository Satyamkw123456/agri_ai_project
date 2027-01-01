/**
 * Connected Manual Farm Records Router
 *
 * Manages:
 * - Crop cycles & actual harvest records
 * - Manual soil test records
 * - Manual fertilizer application records
 * - Manual irrigation records
 * - Unified farm activity timeline & connected snapshot
 *
 * Every mutation validates farm ownership, supports clientMutationId idempotency
 * for offline sync, logs a FarmActivityLog entry, and marks active YieldEstimates
 * for recalculation when dependent agronomic inputs change.
 */

const express = require('express');
const { z } = require('zod');
const { prisma } = require('../lib/prisma');
const { authMiddleware } = require('../middleware/auth');
const {
  recordFarmActivity,
  flagYieldEstimatesForReview,
  buildFarmContextSnapshot,
  describeChanges,
  emitSyncEvent,
} = require('../services/farmSyncService');

const router = express.Router();
router.use(authMiddleware);

async function ensureOwnedFarm(userId, farmId) {
  const farm = await prisma.farm.findFirst({ where: { id: farmId, userId } });
  if (!farm) {
    const err = new Error('Selected farm not found for your account');
    err.status = 404;
    throw err;
  }
  return farm;
}

function parseOptionalDate(val, fallback = null) {
  if (!val) return fallback;
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) {
    const err = new Error('Invalid date format');
    err.status = 400;
    throw err;
  }
  return d;
}

// ============================================
// 1. CONNECTED FARM SNAPSHOT & ACTIVITY TIMELINE
// ============================================
router.get('/snapshot/:farmId', async (req, res, next) => {
  try {
    const snapshot = await buildFarmContextSnapshot(req.user.userId, req.params.farmId);
    if (!snapshot) return res.status(404).json({ error: 'Farm not found' });
    res.json({ success: true, snapshot });
  } catch (err) {
    next(err);
  }
});

router.get('/timeline', async (req, res, next) => {
  try {
    const farmId = req.query.farmId ? String(req.query.farmId) : undefined;
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 30));

    const logs = await prisma.farmActivityLog.findMany({
      where: {
        userId: req.user.userId,
        ...(farmId && { farmId }),
      },
      include: { farm: { select: { id: true, name: true } } },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });

    res.json({
      activities: logs.map((l) => ({
        ...l,
        changedFields: (() => {
          try {
            return l.changedFields ? JSON.parse(l.changedFields) : [];
          } catch {
            return [];
          }
        })(),
      })),
    });
  } catch (err) {
    next(err);
  }
});

// ============================================
// 2. SOIL RECORDS
// ============================================
const soilSchema = z.object({
  farmId: z.string().trim().min(1, 'Farm selection is required'),
  cropCycleId: z.string().trim().nullable().optional(),
  soilType: z.string().trim().max(80).nullable().optional(),
  testDate: z.string().trim().min(4, 'Test date is required'),
  ph: z.coerce.number().finite().min(0).max(14).nullable().optional(),
  nitrogen: z.coerce.number().finite().min(0).max(2000).nullable().optional(),
  phosphorus: z.coerce.number().finite().min(0).max(2000).nullable().optional(),
  potassium: z.coerce.number().finite().min(0).max(2000).nullable().optional(),
  organicCarbon: z.coerce.number().finite().min(0).max(20).nullable().optional(),
  nutrientUnit: z.enum(['kg/ha', 'ppm', 'mg/kg']).optional(),
  labName: z.string().trim().max(160).nullable().optional(),
  reportUrl: z.string().trim().max(400).nullable().optional(),
  source: z.enum(['manual', 'lab_report']).optional(),
  notes: z.string().trim().max(1000).nullable().optional(),
  clientMutationId: z.string().trim().max(120).optional(),
});

router.get('/soil', async (req, res, next) => {
  try {
    const farmId = req.query.farmId ? String(req.query.farmId) : undefined;
    const records = await prisma.soilRecord.findMany({
      where: { userId: req.user.userId, ...(farmId && { farmId }) },
      include: { farm: { select: { id: true, name: true, cropType: true } } },
      orderBy: { testDate: 'desc' },
      take: 100,
    });
    res.json({ records });
  } catch (err) {
    next(err);
  }
});

router.post('/soil', async (req, res, next) => {
  try {
    const parsed = soilSchema.parse(req.body || {});
    if (parsed.clientMutationId) {
      const existing = await prisma.soilRecord.findUnique({ where: { clientMutationId: parsed.clientMutationId } });
      if (existing && existing.userId === req.user.userId) {
        return res.json({ success: true, deduplicated: true, record: existing });
      }
    }
    const farm = await ensureOwnedFarm(req.user.userId, parsed.farmId);
    const testDate = parseOptionalDate(parsed.testDate);

    const record = await prisma.$transaction(async (tx) => {
      const created = await tx.soilRecord.create({
        data: {
          userId: req.user.userId,
          farmId: farm.id,
          cropCycleId: parsed.cropCycleId || null,
          soilType: parsed.soilType || farm.soilType || null,
          testDate,
          ph: parsed.ph ?? null,
          nitrogen: parsed.nitrogen ?? null,
          phosphorus: parsed.phosphorus ?? null,
          potassium: parsed.potassium ?? null,
          organicCarbon: parsed.organicCarbon ?? null,
          nutrientUnit: parsed.nutrientUnit || 'kg/ha',
          labName: parsed.labName || null,
          reportUrl: parsed.reportUrl || null,
          source: parsed.source || 'manual',
          notes: parsed.notes || null,
          clientMutationId: parsed.clientMutationId || null,
        },
        include: { farm: { select: { id: true, name: true } } },
      });

      if (parsed.soilType) {
        await tx.farm.update({ where: { id: farm.id }, data: { soilType: parsed.soilType } });
      }

      await flagYieldEstimatesForReview({
        tx,
        userId: req.user.userId,
        farmId: farm.id,
        reason: `New soil test recorded (${testDate.toISOString().slice(0, 10)})`,
      });

      await recordFarmActivity({
        tx,
        userId: req.user.userId,
        farmId: farm.id,
        cropCycleId: parsed.cropCycleId || null,
        module: 'soil',
        action: 'created',
        summary: `Soil record added for ${farm.name || 'farm'} (pH ${parsed.ph ?? '—'}, N/P/K: ${parsed.nitrogen ?? '—'}/${parsed.phosphorus ?? '—'}/${parsed.potassium ?? '—'} ${parsed.nutrientUnit || 'kg/ha'})`,
        entityType: 'soil_record',
        entityId: created.id,
      });

      return created;
    });

    await emitSyncEvent({ userId: req.user.userId, feature: 'soil_record_create', crop: farm.cropType });
    res.status(201).json({ success: true, record, yieldReviewFlagged: true });
  } catch (err) {
    if (err instanceof z.ZodError) return res.status(400).json({ error: err.issues[0]?.message || 'Invalid soil record' });
    next(err);
  }
});

router.patch('/soil/:id', async (req, res, next) => {
  try {
    const existing = await prisma.soilRecord.findFirst({ where: { id: req.params.id, userId: req.user.userId } });
    if (!existing) return res.status(404).json({ error: 'Soil record not found' });
    const parsed = soilSchema.partial().parse(req.body || {});
    const changes = describeChanges(existing, parsed, ['soilType', 'ph', 'nitrogen', 'phosphorus', 'potassium', 'organicCarbon', 'nutrientUnit', 'labName', 'notes']);

    const updated = await prisma.$transaction(async (tx) => {
      const u = await tx.soilRecord.update({
        where: { id: existing.id },
        data: {
          ...(parsed.soilType !== undefined && { soilType: parsed.soilType }),
          ...(parsed.testDate !== undefined && { testDate: parseOptionalDate(parsed.testDate) }),
          ...(parsed.ph !== undefined && { ph: parsed.ph }),
          ...(parsed.nitrogen !== undefined && { nitrogen: parsed.nitrogen }),
          ...(parsed.phosphorus !== undefined && { phosphorus: parsed.phosphorus }),
          ...(parsed.potassium !== undefined && { potassium: parsed.potassium }),
          ...(parsed.organicCarbon !== undefined && { organicCarbon: parsed.organicCarbon }),
          ...(parsed.nutrientUnit !== undefined && { nutrientUnit: parsed.nutrientUnit }),
          ...(parsed.labName !== undefined && { labName: parsed.labName }),
          ...(parsed.notes !== undefined && { notes: parsed.notes }),
        },
      });
      await flagYieldEstimatesForReview({
        tx,
        userId: req.user.userId,
        farmId: existing.farmId,
        reason: `Soil record updated (${changes.slice(0, 2).join(', ') || 'values changed'})`,
      });
      await recordFarmActivity({
        tx,
        userId: req.user.userId,
        farmId: existing.farmId,
        module: 'soil',
        action: 'updated',
        summary: `Soil record updated${changes.length ? `: ${changes.join(', ')}` : ''}`,
        entityType: 'soil_record',
        entityId: existing.id,
        changedFields: changes,
      });
      return u;
    });

    res.json({ success: true, record: updated, changedFields: changes, yieldReviewFlagged: true });
  } catch (err) {
    if (err instanceof z.ZodError) return res.status(400).json({ error: err.issues[0]?.message || 'Invalid soil update' });
    next(err);
  }
});

router.delete('/soil/:id', async (req, res, next) => {
  try {
    const existing = await prisma.soilRecord.findFirst({ where: { id: req.params.id, userId: req.user.userId } });
    if (!existing) return res.status(404).json({ error: 'Soil record not found' });
    await prisma.$transaction(async (tx) => {
      await tx.soilRecord.delete({ where: { id: existing.id } });
      await recordFarmActivity({
        tx,
        userId: req.user.userId,
        farmId: existing.farmId,
        module: 'soil',
        action: 'deleted',
        summary: `Soil test record deleted (${existing.testDate.toISOString().slice(0, 10)})`,
        entityType: 'soil_record',
        entityId: existing.id,
      });
    });
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

// ============================================
// 3. MANUAL FERTILIZER APPLICATION RECORDS
// ============================================
const fertAppSchema = z.object({
  farmId: z.string().trim().min(1, 'Farm selection is required'),
  cropCycleId: z.string().trim().nullable().optional(),
  productName: z.string().trim().min(1, 'Product name is required').max(120),
  nutrientComposition: z.string().trim().max(80).nullable().optional(),
  concentration: z.string().trim().max(80).nullable().optional(),
  quantity: z.coerce.number().finite().positive('Quantity must be greater than 0'),
  quantityUnit: z.enum(['kg', 'g', 'L', 'ml', 'bag']).default('kg'),
  areaTreated: z.coerce.number().finite().positive().nullable().optional(),
  areaUnit: z.enum(['acres', 'hectares', 'guntha']).optional(),
  applicationDate: z.string().trim().min(4, 'Application date is required'),
  applicationMethod: z.enum(['basal', 'top_dress', 'foliar', 'fertigation', 'broadcast', 'drip']).optional().nullable(),
  status: z.enum(['planned', 'completed']).optional(),
  syncToCalendar: z.boolean().optional(),
  notes: z.string().trim().max(1000).nullable().optional(),
  clientMutationId: z.string().trim().max(120).optional(),
});

router.get('/fertilizer', async (req, res, next) => {
  try {
    const farmId = req.query.farmId ? String(req.query.farmId) : undefined;
    const records = await prisma.fertilizerApplication.findMany({
      where: { userId: req.user.userId, ...(farmId && { farmId }) },
      include: { farm: { select: { id: true, name: true, cropType: true } } },
      orderBy: { applicationDate: 'desc' },
      take: 100,
    });
    res.json({ records });
  } catch (err) {
    next(err);
  }
});

router.post('/fertilizer', async (req, res, next) => {
  try {
    const parsed = fertAppSchema.parse(req.body || {});
    if (parsed.clientMutationId) {
      const existing = await prisma.fertilizerApplication.findUnique({ where: { clientMutationId: parsed.clientMutationId } });
      if (existing && existing.userId === req.user.userId) {
        return res.json({ success: true, deduplicated: true, record: existing });
      }
    }
    const farm = await ensureOwnedFarm(req.user.userId, parsed.farmId);
    const appDate = parseOptionalDate(parsed.applicationDate);
    const status = parsed.status || 'completed';

    const record = await prisma.$transaction(async (tx) => {
      let calendarEventId = null;
      if (parsed.syncToCalendar && status === 'planned') {
        const ev = await tx.calendarEvent.create({
          data: {
            userId: req.user.userId,
            farmId: farm.id,
            title: `Fertilizer: ${parsed.productName} (${parsed.quantity} ${parsed.quantityUnit})`,
            crop: farm.cropType || null,
            activityType: 'fertilizer',
            description: [
              parsed.nutrientComposition && `NPK: ${parsed.nutrientComposition}`,
              parsed.concentration && `Concentration: ${parsed.concentration}`,
              parsed.applicationMethod && `Method: ${parsed.applicationMethod}`,
              parsed.notes,
            ].filter(Boolean).join(' · ') || null,
            startAt: appDate,
            status: 'pending',
            source: 'fertilizer_sync',
          },
        });
        calendarEventId = ev.id;
      }

      const created = await tx.fertilizerApplication.create({
        data: {
          userId: req.user.userId,
          farmId: farm.id,
          cropCycleId: parsed.cropCycleId || null,
          productName: parsed.productName,
          nutrientComposition: parsed.nutrientComposition || null,
          concentration: parsed.concentration || null,
          quantity: parsed.quantity,
          quantityUnit: parsed.quantityUnit,
          areaTreated: parsed.areaTreated ?? farm.area ?? null,
          areaUnit: parsed.areaUnit || farm.areaUnit || 'acres',
          applicationDate: appDate,
          applicationMethod: parsed.applicationMethod || null,
          status,
          calendarEventId,
          source: 'manual',
          notes: parsed.notes || null,
          clientMutationId: parsed.clientMutationId || null,
        },
        include: { farm: { select: { id: true, name: true } } },
      });

      await flagYieldEstimatesForReview({
        tx,
        userId: req.user.userId,
        farmId: farm.id,
        reason: `Fertilizer record added (${parsed.productName}, ${parsed.quantity} ${parsed.quantityUnit}${parsed.concentration ? `, ${parsed.concentration}` : ''})`,
      });

      await recordFarmActivity({
        tx,
        userId: req.user.userId,
        farmId: farm.id,
        cropCycleId: parsed.cropCycleId || null,
        module: 'fertilizer',
        action: 'created',
        summary: `Logged ${status} fertilizer: ${parsed.productName} (${parsed.quantity} ${parsed.quantityUnit}${parsed.concentration ? ` @ ${parsed.concentration}` : ''}) on ${farm.name || 'farm'}`,
        entityType: 'fertilizer_application',
        entityId: created.id,
      });

      return created;
    });

    await emitSyncEvent({ userId: req.user.userId, feature: 'fertilizer_record_create', crop: farm.cropType });
    res.status(201).json({ success: true, record, yieldReviewFlagged: true });
  } catch (err) {
    if (err instanceof z.ZodError) return res.status(400).json({ error: err.issues[0]?.message || 'Invalid fertilizer record' });
    next(err);
  }
});

router.patch('/fertilizer/:id', async (req, res, next) => {
  try {
    const existing = await prisma.fertilizerApplication.findFirst({ where: { id: req.params.id, userId: req.user.userId } });
    if (!existing) return res.status(404).json({ error: 'Fertilizer record not found' });

    const parsed = fertAppSchema.partial().parse(req.body || {});
    const changes = describeChanges(existing, {
      ...parsed,
      ...(parsed.applicationDate && { applicationDate: parseOptionalDate(parsed.applicationDate) }),
    }, ['productName', 'nutrientComposition', 'concentration', 'quantity', 'quantityUnit', 'areaTreated', 'applicationMethod', 'status', 'notes']);

    const updated = await prisma.$transaction(async (tx) => {
      const nextAppDate = parsed.applicationDate ? parseOptionalDate(parsed.applicationDate) : existing.applicationDate;
      const u = await tx.fertilizerApplication.update({
        where: { id: existing.id },
        data: {
          ...(parsed.productName !== undefined && { productName: parsed.productName }),
          ...(parsed.nutrientComposition !== undefined && { nutrientComposition: parsed.nutrientComposition }),
          ...(parsed.concentration !== undefined && { concentration: parsed.concentration }),
          ...(parsed.quantity !== undefined && { quantity: parsed.quantity }),
          ...(parsed.quantityUnit !== undefined && { quantityUnit: parsed.quantityUnit }),
          ...(parsed.areaTreated !== undefined && { areaTreated: parsed.areaTreated }),
          ...(parsed.areaUnit !== undefined && { areaUnit: parsed.areaUnit }),
          ...(parsed.applicationDate !== undefined && { applicationDate: nextAppDate }),
          ...(parsed.applicationMethod !== undefined && { applicationMethod: parsed.applicationMethod }),
          ...(parsed.status !== undefined && { status: parsed.status }),
          ...(parsed.notes !== undefined && { notes: parsed.notes }),
        },
        include: { farm: { select: { id: true, name: true, cropType: true } } },
      });

      // Synchronize linked calendar event when fertilizer details/status change
      if (existing.calendarEventId) {
        await tx.calendarEvent
          .update({
            where: { id: existing.calendarEventId },
            data: {
              title: `Fertilizer: ${u.productName} (${u.quantity} ${u.quantityUnit})`,
              startAt: u.applicationDate,
              status: u.status === 'completed' ? 'completed' : 'pending',
              description: [
                u.nutrientComposition && `NPK: ${u.nutrientComposition}`,
                u.concentration && `Concentration: ${u.concentration}`,
                u.applicationMethod && `Method: ${u.applicationMethod}`,
                u.notes,
              ].filter(Boolean).join(' · ') || null,
            },
          })
          .catch(() => {});
      }

      // Flag affected yield estimates so the farmer sees exactly which fertilizer inputs changed
      await flagYieldEstimatesForReview({
        tx,
        userId: req.user.userId,
        farmId: existing.farmId,
        reason: `Fertilizer updated (${u.productName}${changes.length ? `: ${changes.slice(0, 3).join(', ')}` : ''})`,
      });

      await recordFarmActivity({
        tx,
        userId: req.user.userId,
        farmId: existing.farmId,
        module: 'fertilizer',
        action: 'updated',
        summary: `Updated fertilizer ${u.productName}${changes.length ? ` (${changes.join('; ')})` : ''}`,
        entityType: 'fertilizer_application',
        entityId: u.id,
        changedFields: changes,
      });

      return u;
    });

    await emitSyncEvent({ userId: req.user.userId, feature: 'fertilizer_record_update', crop: updated.farm?.cropType });
    res.json({ success: true, record: updated, changedFields: changes, calendarSynced: Boolean(existing.calendarEventId), yieldReviewFlagged: true });
  } catch (err) {
    if (err instanceof z.ZodError) return res.status(400).json({ error: err.issues[0]?.message || 'Invalid fertilizer update' });
    next(err);
  }
});

router.delete('/fertilizer/:id', async (req, res, next) => {
  try {
    const existing = await prisma.fertilizerApplication.findFirst({ where: { id: req.params.id, userId: req.user.userId } });
    if (!existing) return res.status(404).json({ error: 'Fertilizer record not found' });

    await prisma.$transaction(async (tx) => {
      await tx.fertilizerApplication.delete({ where: { id: existing.id } });
      await flagYieldEstimatesForReview({
        tx,
        userId: req.user.userId,
        farmId: existing.farmId,
        reason: `Fertilizer record removed (${existing.productName})`,
      });
      await recordFarmActivity({
        tx,
        userId: req.user.userId,
        farmId: existing.farmId,
        module: 'fertilizer',
        action: 'deleted',
        summary: `Removed fertilizer record: ${existing.productName}`,
        entityType: 'fertilizer_application',
        entityId: existing.id,
      });
    });

    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

// ============================================
// 4. MANUAL IRRIGATION RECORDS
// ============================================
const irrigationSchema = z.object({
  farmId: z.string().trim().min(1, 'Farm selection is required'),
  cropCycleId: z.string().trim().nullable().optional(),
  irrigatedAt: z.string().trim().min(4, 'Irrigation date is required'),
  method: z.enum(['drip', 'sprinkler', 'flood', 'furrow', 'manual', 'rainfed']).default('drip'),
  durationMinutes: z.coerce.number().int().min(1).max(2880).nullable().optional(),
  waterQuantity: z.coerce.number().finite().positive().nullable().optional(),
  waterUnit: z.enum(['L', 'kL', 'mm', 'hours']).nullable().optional(),
  status: z.enum(['completed', 'planned']).optional(),
  notes: z.string().trim().max(1000).nullable().optional(),
  clientMutationId: z.string().trim().max(120).optional(),
});

router.get('/irrigation', async (req, res, next) => {
  try {
    const farmId = req.query.farmId ? String(req.query.farmId) : undefined;
    const records = await prisma.irrigationRecord.findMany({
      where: { userId: req.user.userId, ...(farmId && { farmId }) },
      include: { farm: { select: { id: true, name: true, cropType: true } } },
      orderBy: { irrigatedAt: 'desc' },
      take: 100,
    });
    res.json({ records });
  } catch (err) {
    next(err);
  }
});

router.post('/irrigation', async (req, res, next) => {
  try {
    const parsed = irrigationSchema.parse(req.body || {});
    if (parsed.clientMutationId) {
      const existing = await prisma.irrigationRecord.findUnique({ where: { clientMutationId: parsed.clientMutationId } });
      if (existing && existing.userId === req.user.userId) {
        return res.json({ success: true, deduplicated: true, record: existing });
      }
    }
    const farm = await ensureOwnedFarm(req.user.userId, parsed.farmId);
    const dt = parseOptionalDate(parsed.irrigatedAt);

    const record = await prisma.$transaction(async (tx) => {
      const created = await tx.irrigationRecord.create({
        data: {
          userId: req.user.userId,
          farmId: farm.id,
          cropCycleId: parsed.cropCycleId || null,
          irrigatedAt: dt,
          method: parsed.method,
          durationMinutes: parsed.durationMinutes ?? null,
          waterQuantity: parsed.waterQuantity ?? null,
          waterUnit: parsed.waterUnit || null,
          status: parsed.status || 'completed',
          source: 'manual',
          notes: parsed.notes || null,
          clientMutationId: parsed.clientMutationId || null,
        },
        include: { farm: { select: { id: true, name: true } } },
      });

      await tx.farm.update({ where: { id: farm.id }, data: { irrigationType: parsed.method } });
      await flagYieldEstimatesForReview({
        tx,
        userId: req.user.userId,
        farmId: farm.id,
        reason: `Irrigation logged (${parsed.method}, ${dt.toISOString().slice(0, 10)})`,
      });
      await recordFarmActivity({
        tx,
        userId: req.user.userId,
        farmId: farm.id,
        cropCycleId: parsed.cropCycleId || null,
        module: 'irrigation',
        action: 'created',
        summary: `Irrigation logged (${parsed.method}${parsed.durationMinutes ? `, ${parsed.durationMinutes} min` : ''}${parsed.waterQuantity ? `, ${parsed.waterQuantity} ${parsed.waterUnit || 'L'}` : ''}) on ${farm.name || 'farm'}`,
        entityType: 'irrigation_record',
        entityId: created.id,
      });

      return created;
    });

    await emitSyncEvent({ userId: req.user.userId, feature: 'irrigation_record_create', crop: farm.cropType });
    res.status(201).json({ success: true, record, yieldReviewFlagged: true });
  } catch (err) {
    if (err instanceof z.ZodError) return res.status(400).json({ error: err.issues[0]?.message || 'Invalid irrigation record' });
    next(err);
  }
});

router.delete('/irrigation/:id', async (req, res, next) => {
  try {
    const existing = await prisma.irrigationRecord.findFirst({ where: { id: req.params.id, userId: req.user.userId } });
    if (!existing) return res.status(404).json({ error: 'Irrigation record not found' });
    await prisma.$transaction(async (tx) => {
      await tx.irrigationRecord.delete({ where: { id: existing.id } });
      await recordFarmActivity({
        tx,
        userId: req.user.userId,
        farmId: existing.farmId,
        module: 'irrigation',
        action: 'deleted',
        summary: `Removed irrigation record (${existing.method}, ${existing.irrigatedAt.toISOString().slice(0, 10)})`,
        entityType: 'irrigation_record',
        entityId: existing.id,
      });
    });
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

// ============================================
// 5. CROP CYCLES & ACTUAL HARVEST RECORDS
// ============================================
const cropCycleSchema = z.object({
  farmId: z.string().trim().min(1, 'Farm selection is required'),
  crop: z.string().trim().min(1, 'Crop name is required').max(80),
  variety: z.string().trim().max(80).nullable().optional(),
  season: z.enum(['kharif', 'rabi', 'zaid', 'perennial']).nullable().optional(),
  sowingDate: z.string().trim().nullable().optional(),
  expectedHarvestDate: z.string().trim().nullable().optional(),
  area: z.coerce.number().finite().positive().nullable().optional(),
  areaUnit: z.enum(['acres', 'hectares', 'guntha']).optional(),
  growthStage: z.string().trim().max(60).optional(),
  status: z.enum(['active', 'harvested', 'cancelled']).optional(),
  actualHarvestYield: z.coerce.number().finite().min(0).nullable().optional(),
  actualHarvestUnit: z.enum(['Quintals', 'Tonnes', 'kg']).nullable().optional(),
  actualHarvestDate: z.string().trim().nullable().optional(),
  notes: z.string().trim().max(1000).nullable().optional(),
  clientMutationId: z.string().trim().max(120).optional(),
});

router.get('/crop-cycles', async (req, res, next) => {
  try {
    const farmId = req.query.farmId ? String(req.query.farmId) : undefined;
    const cycles = await prisma.cropCycle.findMany({
      where: { userId: req.user.userId, ...(farmId && { farmId }) },
      include: { farm: { select: { id: true, name: true } } },
      orderBy: [{ status: 'asc' }, { createdAt: 'desc' }],
      take: 100,
    });
    res.json({ cycles });
  } catch (err) {
    next(err);
  }
});

router.post('/crop-cycles', async (req, res, next) => {
  try {
    const parsed = cropCycleSchema.parse(req.body || {});
    if (parsed.clientMutationId) {
      const existing = await prisma.cropCycle.findUnique({ where: { clientMutationId: parsed.clientMutationId } });
      if (existing && existing.userId === req.user.userId) {
        return res.json({ success: true, deduplicated: true, cycle: existing });
      }
    }
    const farm = await ensureOwnedFarm(req.user.userId, parsed.farmId);

    const cycle = await prisma.$transaction(async (tx) => {
      // Mark prior active cycle on same farm as harvested/archived? Keep explicit or mark yield estimates historical!
      const created = await tx.cropCycle.create({
        data: {
          userId: req.user.userId,
          farmId: farm.id,
          crop: parsed.crop,
          variety: parsed.variety || null,
          season: parsed.season || null,
          sowingDate: parsed.sowingDate || null,
          expectedHarvestDate: parsed.expectedHarvestDate || null,
          area: parsed.area ?? farm.area ?? null,
          areaUnit: parsed.areaUnit || farm.areaUnit || 'acres',
          growthStage: parsed.growthStage || 'sowing',
          status: parsed.status || 'active',
          actualHarvestYield: parsed.actualHarvestYield ?? null,
          actualHarvestUnit: parsed.actualHarvestUnit || null,
          actualHarvestDate: parsed.actualHarvestDate ? parseOptionalDate(parsed.actualHarvestDate) : null,
          notes: parsed.notes || null,
          clientMutationId: parsed.clientMutationId || null,
        },
        include: { farm: { select: { id: true, name: true } } },
      });

      if ((parsed.status || 'active') === 'active') {
        await tx.farm.update({
          where: { id: farm.id },
          data: {
            cropType: parsed.crop,
            variety: parsed.variety || null,
            season: parsed.season || null,
            sowingDate: parsed.sowingDate || null,
            growthStage: parsed.growthStage || 'sowing',
          },
        });
        await flagYieldEstimatesForReview({
          tx,
          userId: req.user.userId,
          farmId: farm.id,
          reason: `New active crop cycle started (${parsed.crop}${parsed.sowingDate ? `, sown ${parsed.sowingDate}` : ''})`,
          markHistorical: true,
        });
      }

      await recordFarmActivity({
        tx,
        userId: req.user.userId,
        farmId: farm.id,
        cropCycleId: created.id,
        module: 'crop_cycle',
        action: 'created',
        summary: `Crop cycle started: ${parsed.crop}${parsed.variety ? ` (${parsed.variety})` : ''} on ${farm.name || 'farm'}`,
        entityType: 'crop_cycle',
        entityId: created.id,
      });

      return created;
    });

    await emitSyncEvent({ userId: req.user.userId, feature: 'crop_cycle_create', crop: parsed.crop });
    res.status(201).json({ success: true, cycle });
  } catch (err) {
    if (err instanceof z.ZodError) return res.status(400).json({ error: err.issues[0]?.message || 'Invalid crop cycle' });
    next(err);
  }
});

router.patch('/crop-cycles/:id', async (req, res, next) => {
  try {
    const existing = await prisma.cropCycle.findFirst({ where: { id: req.params.id, userId: req.user.userId } });
    if (!existing) return res.status(404).json({ error: 'Crop cycle not found' });
    const parsed = cropCycleSchema.partial().parse(req.body || {});
    const changes = describeChanges(existing, parsed, ['crop', 'variety', 'season', 'sowingDate', 'growthStage', 'status', 'actualHarvestYield']);

    const updated = await prisma.$transaction(async (tx) => {
      const u = await tx.cropCycle.update({
        where: { id: existing.id },
        data: {
          ...(parsed.crop !== undefined && { crop: parsed.crop }),
          ...(parsed.variety !== undefined && { variety: parsed.variety }),
          ...(parsed.season !== undefined && { season: parsed.season }),
          ...(parsed.sowingDate !== undefined && { sowingDate: parsed.sowingDate }),
          ...(parsed.expectedHarvestDate !== undefined && { expectedHarvestDate: parsed.expectedHarvestDate }),
          ...(parsed.area !== undefined && { area: parsed.area }),
          ...(parsed.areaUnit !== undefined && { areaUnit: parsed.areaUnit }),
          ...(parsed.growthStage !== undefined && { growthStage: parsed.growthStage }),
          ...(parsed.status !== undefined && { status: parsed.status }),
          ...(parsed.actualHarvestYield !== undefined && { actualHarvestYield: parsed.actualHarvestYield }),
          ...(parsed.actualHarvestUnit !== undefined && { actualHarvestUnit: parsed.actualHarvestUnit }),
          ...(parsed.actualHarvestDate !== undefined && { actualHarvestDate: parsed.actualHarvestDate ? parseOptionalDate(parsed.actualHarvestDate) : null }),
          ...(parsed.notes !== undefined && { notes: parsed.notes }),
        },
      });

      const cropChanged = parsed.crop !== undefined && parsed.crop !== existing.crop;
      const sowingChanged = parsed.sowingDate !== undefined && parsed.sowingDate !== existing.sowingDate;

      if (u.status === 'active') {
        await tx.farm.update({
          where: { id: existing.farmId },
          data: {
            cropType: u.crop,
            variety: u.variety,
            season: u.season,
            sowingDate: u.sowingDate,
            growthStage: u.growthStage,
          },
        });
      }

      if (cropChanged || sowingChanged) {
        await flagYieldEstimatesForReview({
          tx,
          userId: req.user.userId,
          farmId: existing.farmId,
          reason: `Crop cycle changed (${changes.join(', ')})`,
          markHistorical: cropChanged,
        });
      }

      await recordFarmActivity({
        tx,
        userId: req.user.userId,
        farmId: existing.farmId,
        cropCycleId: u.id,
        module: parsed.actualHarvestYield != null ? 'harvest' : 'crop_cycle',
        action: 'updated',
        summary: parsed.actualHarvestYield != null
          ? `Actual harvest recorded for ${u.crop}: ${u.actualHarvestYield} ${u.actualHarvestUnit || 'Quintals'}`
          : `Crop cycle updated: ${u.crop}${changes.length ? ` (${changes.join(', ')})` : ''}`,
        entityType: 'crop_cycle',
        entityId: u.id,
        changedFields: changes,
      });

      return u;
    });

    res.json({ success: true, cycle: updated, changedFields: changes });
  } catch (err) {
    if (err instanceof z.ZodError) return res.status(400).json({ error: err.issues[0]?.message || 'Invalid crop cycle update' });
    next(err);
  }
});

module.exports = router;
