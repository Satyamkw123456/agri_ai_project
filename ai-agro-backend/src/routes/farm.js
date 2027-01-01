const express = require('express');
const { z } = require('zod');
const { prisma } = require('../lib/prisma');
const { authMiddleware } = require('../middleware/auth');
const { assessFarmPolygon } = require('../ml/agroModels');
const { recordFarmActivity, flagYieldEstimatesForReview } = require('../services/farmSyncService');
const { trackEvent } = require('../lib/telemetry');

const router = express.Router();
router.use(authMiddleware);

function validatePolygonGeoJson(polygon) {
  if (!polygon) return { valid: true, value: null };
  if (typeof polygon !== 'object' || polygon.type !== 'Polygon' || !Array.isArray(polygon.coordinates)) {
    return { valid: false, error: 'Polygon must be a valid GeoJSON Polygon object.' };
  }
  const ring = polygon.coordinates[0];
  if (!Array.isArray(ring) || ring.length < 4) {
    return { valid: false, error: 'Polygon boundary requires at least 3 distinct corners.' };
  }
  for (const pt of ring) {
    if (!Array.isArray(pt) || pt.length < 2) {
      return { valid: false, error: 'Each polygon coordinate must be [longitude, latitude].' };
    }
    const [lon, lat] = pt;
    if (!Number.isFinite(lon) || !Number.isFinite(lat) || lat < -90 || lat > 90 || lon < -180 || lon > 180) {
      return { valid: false, error: 'Polygon coordinates contain out-of-range latitude/longitude values.' };
    }
  }
  const first = ring[0];
  const last = ring[ring.length - 1];
  const normalizedRing =
    first[0] === last[0] && first[1] === last[1] ? ring : [...ring, [first[0], first[1]]];
  const uniqueKeys = new Set(normalizedRing.slice(0, -1).map(([lo, la]) => `${lo.toFixed(6)},${la.toFixed(6)}`));
  if (uniqueKeys.size < 3) {
    return { valid: false, error: 'Polygon must contain at least 3 distinct corner points.' };
  }
  return { valid: true, value: { type: 'Polygon', coordinates: [normalizedRing] } };
}

const farmCreateSchema = z.object({
  name: z.string().trim().min(1, 'Farm name is required').max(120),
  cropType: z.string().trim().max(80).optional().nullable(),
  variety: z.string().trim().max(80).optional().nullable(),
  season: z.enum(['kharif', 'rabi', 'zaid', 'perennial']).optional().nullable(),
  sowingDate: z.string().trim().max(40).optional().nullable(),
  growthStage: z.string().trim().max(60).optional().nullable(),
  soilType: z.string().trim().max(60).optional().nullable(),
  irrigationType: z.enum(['rainfed', 'canal', 'borewell', 'drip', 'sprinkler', 'flood', 'furrow', 'manual']).optional().nullable(),
  area: z.union([z.number(), z.string(), z.null()]).optional(),
  areaUnit: z.enum(['acres', 'hectares', 'guntha']).optional(),
  locationLabel: z.string().trim().max(200).optional().nullable(),
  latitude: z.union([z.number(), z.string(), z.null()]).optional(),
  longitude: z.union([z.number(), z.string(), z.null()]).optional(),
  polygon: z.unknown().optional(),
  clientMutationId: z.string().trim().max(120).optional(),
});

const farmUpdateSchema = farmCreateSchema.partial().extend({
  status: z.enum(['active', 'archived']).optional(),
});

function toNullableFloat(v, min = -Infinity, max = Infinity) {
  if (v === undefined || v === null || v === '') return null;
  const n = Number(v);
  if (!Number.isFinite(n) || n < min || n > max) return undefined;
  return n;
}

function serializeFarm(f) {
  let polygon = null;
  if (f.polygon) {
    try {
      polygon = JSON.parse(f.polygon);
    } catch {
      polygon = null;
    }
  }
  const assessment = polygon ? assessFarmPolygon(polygon) : null;
  return {
    ...f,
    polygon,
    assessment,
  };
}

// GET /api/farms
router.get('/', async (req, res, next) => {
  try {
    const includeArchived = req.query.includeArchived === 'true';
    const farms = await prisma.farm.findMany({
      where: {
        userId: req.user.userId,
        ...(!includeArchived && { status: 'active' }),
      },
      include: {
        _count: {
          select: {
            scans: true,
            calendarEvents: true,
            yieldEstimates: true,
            pestObservations: true,
            soilRecords: true,
            fertilizerApps: true,
            irrigationRecords: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
    res.json(farms.map(serializeFarm));
  } catch (err) {
    next(err);
  }
});

// GET /api/farms/:id
router.get('/:id', async (req, res, next) => {
  try {
    const farm = await prisma.farm.findFirst({
      where: { id: req.params.id, userId: req.user.userId },
      include: {
        _count: {
          select: { scans: true, calendarEvents: true, yieldEstimates: true, fertilizerPlans: true, pestObservations: true },
        },
        scans: { orderBy: { createdAt: 'desc' }, take: 5 },
        calendarEvents: { orderBy: { startAt: 'asc' }, take: 5 },
      },
    });
    if (!farm) return res.status(404).json({ error: 'Farm not found' });
    res.json(serializeFarm(farm));
  } catch (err) {
    next(err);
  }
});

// POST /api/farms — Auto-computes spherical GeoJSON area/centroid if polygon provided
router.post('/', async (req, res, next) => {
  try {
    const parsed = farmCreateSchema.parse(req.body || {});
    if (parsed.clientMutationId) {
      const existing = await prisma.farm.findUnique({ where: { clientMutationId: parsed.clientMutationId } });
      if (existing && existing.userId === req.user.userId) {
        return res.json(serializeFarm(existing));
      }
    }
    const lat = toNullableFloat(parsed.latitude, -90, 90);
    const lon = toNullableFloat(parsed.longitude, -180, 180);
    if (lat === undefined || lon === undefined) {
      return res.status(400).json({ error: 'Invalid latitude or longitude coordinates' });
    }

    const polyCheck = validatePolygonGeoJson(parsed.polygon);
    if (!polyCheck.valid) {
      return res.status(400).json({ error: polyCheck.error });
    }
    const polygonStr = polyCheck.value ? JSON.stringify(polyCheck.value) : null;
    const assessment = polyCheck.value ? assessFarmPolygon(polyCheck.value) : null;

    const unit = parsed.areaUnit || 'acres';
    const rawArea = toNullableFloat(parsed.area, 0, 1000000);
    let computedArea = rawArea;
    if (computedArea === null && assessment) {
      computedArea =
        unit === 'hectares'
          ? assessment.areaHectares
          : unit === 'guntha'
            ? Number((assessment.areaAcres * 40).toFixed(1))
            : assessment.areaAcres;
    }

    const newFarm = await prisma.farm.create({
      data: {
        userId: req.user.userId,
        name: parsed.name,
        cropType: parsed.cropType || null,
        variety: parsed.variety || null,
        season: parsed.season || null,
        sowingDate: parsed.sowingDate || null,
        growthStage: parsed.growthStage || null,
        soilType: parsed.soilType || null,
        irrigationType: parsed.irrigationType || null,
        area: computedArea,
        areaUnit: unit,
        locationLabel: parsed.locationLabel || null,
        latitude: lat ?? assessment?.centroid?.latitude ?? null,
        longitude: lon ?? assessment?.centroid?.longitude ?? null,
        polygon: polygonStr,
        status: 'active',
        clientMutationId: parsed.clientMutationId || null,
      },
    });

    await recordFarmActivity({
      userId: req.user.userId,
      farmId: newFarm.id,
      module: 'farm',
      action: 'created',
      summary: `Farm registered: ${newFarm.name}${newFarm.cropType ? ` (${newFarm.cropType})` : ''}${polygonStr ? ' with mapped boundary' : ''}`,
      entityType: 'farm',
      entityId: newFarm.id,
    }).catch(() => {});

    await trackEvent({
      userId: req.user.userId,
      eventType: polygonStr ? 'map_boundary_saved' : 'feature_used',
      feature: 'farm_mapping',
      crop: newFarm.cropType,
    });

    res.status(201).json(serializeFarm(newFarm));
  } catch (err) {
    if (err instanceof z.ZodError) {
      return res.status(400).json({ error: err.issues[0]?.message || 'Invalid farm input' });
    }
    next(err);
  }
});

// PUT /api/farms/:id
router.put('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    const existingFarm = await prisma.farm.findUnique({ where: { id } });

    if (!existingFarm) return res.status(404).json({ error: 'Farm not found' });
    if (existingFarm.userId !== req.user.userId) {
      return res.status(403).json({ error: 'Unauthorized to update this farm' });
    }

    const parsed = farmUpdateSchema.parse(req.body || {});
    const dataToUpdate = {};

    if (parsed.name !== undefined) dataToUpdate.name = parsed.name;
    if (parsed.cropType !== undefined) dataToUpdate.cropType = parsed.cropType;
    if (parsed.variety !== undefined) dataToUpdate.variety = parsed.variety;
    if (parsed.season !== undefined) dataToUpdate.season = parsed.season;
    if (parsed.sowingDate !== undefined) dataToUpdate.sowingDate = parsed.sowingDate;
    if (parsed.growthStage !== undefined) dataToUpdate.growthStage = parsed.growthStage;
    if (parsed.soilType !== undefined) dataToUpdate.soilType = parsed.soilType;
    if (parsed.irrigationType !== undefined) dataToUpdate.irrigationType = parsed.irrigationType;
    if (parsed.areaUnit !== undefined) dataToUpdate.areaUnit = parsed.areaUnit;
    if (parsed.locationLabel !== undefined) dataToUpdate.locationLabel = parsed.locationLabel;
    if (parsed.status !== undefined) dataToUpdate.status = parsed.status;

    if (parsed.polygon !== undefined) {
      const polyCheck = validatePolygonGeoJson(parsed.polygon);
      if (!polyCheck.valid) return res.status(400).json({ error: polyCheck.error });
      dataToUpdate.polygon = polyCheck.value !== null ? JSON.stringify(polyCheck.value) : null;
      const assessment = polyCheck.value ? assessFarmPolygon(polyCheck.value) : null;
      const unit = parsed.areaUnit || existingFarm.areaUnit || 'acres';
      if (parsed.area === undefined && assessment) {
        dataToUpdate.area =
          unit === 'hectares'
            ? assessment.areaHectares
            : unit === 'guntha'
              ? Number((assessment.areaAcres * 40).toFixed(1))
              : assessment.areaAcres;
      }
      if (parsed.latitude === undefined && assessment) dataToUpdate.latitude = assessment.centroid.latitude;
      if (parsed.longitude === undefined && assessment) dataToUpdate.longitude = assessment.centroid.longitude;
    }

    if (parsed.area !== undefined) {
      const a = toNullableFloat(parsed.area, 0, 1000000);
      if (a === undefined) return res.status(400).json({ error: 'Invalid area value' });
      dataToUpdate.area = a;
    }
    if (parsed.latitude !== undefined) {
      const la = toNullableFloat(parsed.latitude, -90, 90);
      if (la === undefined) return res.status(400).json({ error: 'Invalid latitude' });
      dataToUpdate.latitude = la;
    }
    if (parsed.longitude !== undefined) {
      const lo = toNullableFloat(parsed.longitude, -180, 180);
      if (lo === undefined) return res.status(400).json({ error: 'Invalid longitude' });
      dataToUpdate.longitude = lo;
    }

    const updatedFarm = await prisma.farm.update({ where: { id }, data: dataToUpdate });

    const cropChanged = parsed.cropType !== undefined && parsed.cropType !== existingFarm.cropType;
    const areaChanged = dataToUpdate.area !== undefined && dataToUpdate.area !== existingFarm.area;
    if (cropChanged || areaChanged) {
      await flagYieldEstimatesForReview({
        userId: req.user.userId,
        farmId: id,
        reason: cropChanged
          ? `Active crop changed (${existingFarm.cropType || 'unset'} → ${parsed.cropType || 'unset'})`
          : `Farm area updated (${existingFarm.area ?? 'unset'} → ${dataToUpdate.area} ${updatedFarm.areaUnit})`,
        markHistorical: cropChanged,
      }).catch(() => {});
    }

    if (parsed.polygon) {
      await trackEvent({ userId: req.user.userId, eventType: 'map_boundary_saved', feature: 'farm_mapping', crop: updatedFarm.cropType });
    }

    res.json(serializeFarm(updatedFarm));
  } catch (err) {
    if (err instanceof z.ZodError) {
      return res.status(400).json({ error: err.issues[0]?.message || 'Invalid update input' });
    }
    next(err);
  }
});

// DELETE /api/farms/:id
router.delete('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    const existingFarm = await prisma.farm.findUnique({ where: { id } });

    if (!existingFarm) return res.status(404).json({ error: 'Farm not found' });
    if (existingFarm.userId !== req.user.userId) {
      return res.status(403).json({ error: 'Unauthorized to delete this farm' });
    }

    await prisma.farm.delete({ where: { id } });
    res.json({ success: true, message: 'Farm deleted successfully' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
