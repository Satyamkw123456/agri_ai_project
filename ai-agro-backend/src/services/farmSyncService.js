/**
 * Connected Farm Data Synchronization Service
 *
 * Ensures single-source-of-truth propagation whenever a farmer records or updates:
 * - Soil test records
 * - Fertilizer applications (including concentration / quantity / method edits)
 * - Irrigation records
 * - Crop cycles (crop / variety / sowing date / harvest)
 * - Farm boundary / area changes
 *
 * Never silently overwrites historical yield estimates: marks affected active
 * estimates as `needsRecalculation = true` with a clear explanation of what changed,
 * logs an auditable `FarmActivityLog` entry, and refreshes linked planned calendar tasks.
 */

const { prisma } = require('../lib/prisma');
const { trackEvent } = require('../lib/telemetry');

async function recordFarmActivity({
  tx = prisma,
  userId,
  farmId = null,
  cropCycleId = null,
  module,
  action,
  summary,
  entityType = null,
  entityId = null,
  changedFields = [],
}) {
  return tx.farmActivityLog.create({
    data: {
      userId,
      farmId,
      cropCycleId,
      module,
      action,
      summary,
      entityType,
      entityId,
      changedFields: changedFields.length ? JSON.stringify(changedFields) : null,
    },
  });
}

/**
 * Mark active (non-historical) yield estimates for a farm as needing review/recalculation.
 */
async function flagYieldEstimatesForReview({ tx = prisma, userId, farmId, reason, markHistorical = false }) {
  if (!farmId) return { count: 0 };
  const active = await tx.yieldEstimate.findMany({
    where: { userId, farmId, isHistorical: false },
    select: { id: true, recalculationReason: true },
  });
  if (active.length === 0) return { count: 0 };

  if (markHistorical) {
    return tx.yieldEstimate.updateMany({
      where: { userId, farmId, isHistorical: false },
      data: {
        isHistorical: true,
        needsRecalculation: true,
        recalculationReason: reason,
      },
    });
  }

  let count = 0;
  for (const est of active) {
    const existing = est.recalculationReason ? `${est.recalculationReason}; ` : '';
    const merged = existing.includes(reason) ? est.recalculationReason : `${existing}${reason}`.slice(0, 480);
    await tx.yieldEstimate.update({
      where: { id: est.id },
      data: {
        needsRecalculation: true,
        recalculationReason: merged,
      },
    });
    count += 1;
  }
  return { count };
}

/**
 * Build a unified connected-record snapshot for a farm (used by Yield Estimator, Dashboard & AI Advisor).
 */
async function buildFarmContextSnapshot(userId, farmId) {
  if (!farmId) return null;

  const [farm, activeCycle, latestSoil, recentFertilizer, recentIrrigation, recentPests, latestEstimate, pendingTasks] =
    await Promise.all([
      prisma.farm.findFirst({ where: { id: farmId, userId } }),
      prisma.cropCycle.findFirst({ where: { userId, farmId, status: 'active' }, orderBy: { updatedAt: 'desc' } }),
      prisma.soilRecord.findFirst({ where: { userId, farmId }, orderBy: { testDate: 'desc' } }),
      prisma.fertilizerApplication.findMany({
        where: { userId, farmId },
        orderBy: { applicationDate: 'desc' },
        take: 10,
      }),
      prisma.irrigationRecord.findMany({
        where: { userId, farmId },
        orderBy: { irrigatedAt: 'desc' },
        take: 10,
      }),
      prisma.pestObservation.findMany({
        where: { userId, farmId },
        orderBy: { observedAt: 'desc' },
        take: 5,
      }),
      prisma.yieldEstimate.findFirst({
        where: { userId, farmId, isHistorical: false },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.calendarEvent.findMany({
        where: { userId, farmId, status: 'pending' },
        orderBy: { startAt: 'asc' },
        take: 5,
      }),
    ]);

  if (!farm) return null;

  return {
    farm: {
      id: farm.id,
      name: farm.name,
      cropType: activeCycle?.crop || farm.cropType,
      variety: activeCycle?.variety || farm.variety,
      season: activeCycle?.season || farm.season,
      sowingDate: activeCycle?.sowingDate || farm.sowingDate,
      growthStage: activeCycle?.growthStage || farm.growthStage,
      area: farm.area,
      areaUnit: farm.areaUnit,
      soilType: latestSoil?.soilType || farm.soilType,
      irrigationType: farm.irrigationType || recentIrrigation[0]?.method || null,
      latitude: farm.latitude,
      longitude: farm.longitude,
    },
    activeCycle,
    latestSoil,
    fertilizerCount: recentFertilizer.length,
    recentFertilizer,
    irrigationCount: recentIrrigation.length,
    recentIrrigation,
    pestObservationCount: recentPests.length,
    recentPests,
    latestYieldEstimate: latestEstimate,
    pendingTaskCount: pendingTasks.length,
    pendingTasks,
    capturedAt: new Date().toISOString(),
  };
}

/**
 * Compute readable diff descriptions between an existing record and incoming updates.
 */
function describeChanges(existing, incoming, fields) {
  const changed = [];
  for (const field of fields) {
    if (incoming[field] === undefined) continue;
    const prevVal = existing[field] instanceof Date ? existing[field].toISOString().slice(0, 10) : existing[field];
    const nextVal = incoming[field] instanceof Date ? incoming[field].toISOString().slice(0, 10) : incoming[field];
    if (String(prevVal ?? '') !== String(nextVal ?? '')) {
      changed.push(`${field}: "${prevVal ?? 'unset'}" → "${nextVal ?? 'unset'}"`);
    }
  }
  return changed;
}

async function emitSyncEvent({ userId, feature, crop = null, status = 'ok' }) {
  try {
    await trackEvent({
      userId,
      eventType: status === 'ok' ? 'farm_sync_ok' : 'farm_sync_failed',
      feature,
      crop,
    });
  } catch {
    // non-fatal
  }
}

module.exports = {
  recordFarmActivity,
  flagYieldEstimatesForReview,
  buildFarmContextSnapshot,
  describeChanges,
  emitSyncEvent,
};
