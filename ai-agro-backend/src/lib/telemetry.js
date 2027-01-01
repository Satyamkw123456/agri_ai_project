const { prisma } = require('./prisma');
const { redactObject } = require('./security');

// Lightweight in-memory rolling metrics for immediate /admin/system visibility
// (Persisted AnalyticsEvent rows drive long-range BI queries when DB is available.)
const runtimeMetrics = {
  startedAt: Date.now(),
  totalRequests: 0,
  totalErrors: 0,
  latencySamples: [],
  byRoute: new Map(),
};

function recordRequestMetric({ method, route, statusCode, latencyMs }) {
  runtimeMetrics.totalRequests += 1;
  if (statusCode >= 500) runtimeMetrics.totalErrors += 1;

  runtimeMetrics.latencySamples.push(latencyMs);
  if (runtimeMetrics.latencySamples.length > 500) {
    runtimeMetrics.latencySamples.shift();
  }

  const key = `${method} ${route}`;
  const existing = runtimeMetrics.byRoute.get(key) || { count: 0, errors: 0, totalLatencyMs: 0 };
  existing.count += 1;
  if (statusCode >= 400) existing.errors += 1;
  existing.totalLatencyMs += latencyMs;
  runtimeMetrics.byRoute.set(key, existing);
}

function getRuntimeMetricsSnapshot() {
  const samples = [...runtimeMetrics.latencySamples].sort((a, b) => a - b);
  const avg = samples.length ? Math.round(samples.reduce((a, b) => a + b, 0) / samples.length) : 0;
  const p95 = samples.length ? Math.round(samples[Math.floor(samples.length * 0.95)] || samples[samples.length - 1]) : 0;
  return {
    uptimeSeconds: Math.round((Date.now() - runtimeMetrics.startedAt) / 1000),
    totalRequests: runtimeMetrics.totalRequests,
    totalErrors: runtimeMetrics.totalErrors,
    errorRatePercent:
      runtimeMetrics.totalRequests > 0
        ? Number(((runtimeMetrics.totalErrors / runtimeMetrics.totalRequests) * 100).toFixed(2))
        : 0,
    avgLatencyMs: avg,
    p95LatencyMs: p95,
    topRoutes: Array.from(runtimeMetrics.byRoute.entries())
      .map(([route, s]) => ({
        route,
        count: s.count,
        errors: s.errors,
        avgLatencyMs: Math.round(s.totalLatencyMs / Math.max(1, s.count)),
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10),
  };
}

/**
 * Append-only administrative audit log writer (never throws to avoid masking domain errors).
 */
async function logAudit({
  actorId = null,
  actorRole = null,
  action,
  resourceType,
  resourceId = null,
  outcome = 'success',
  reason = null,
  metadata = null,
  correlationId = null,
  ipAddress = null,
}) {
  try {
    await prisma.auditLog.create({
      data: {
        actorId,
        actorRole,
        action: String(action),
        resourceType: String(resourceType),
        resourceId: resourceId ? String(resourceId) : null,
        outcome,
        reason: reason ? String(reason).slice(0, 500) : null,
        metadata: metadata ? JSON.stringify(redactObject(metadata)) : null,
        correlationId: correlationId ? String(correlationId) : null,
        ipAddress: ipAddress ? String(ipAddress).slice(0, 64) : null,
      },
    });
  } catch (err) {
    if (process.env.NODE_ENV !== 'test') {
      console.warn('Audit log write skipped:', err.message);
    }
  }
}

/**
 * Non-blocking product analytics event recorder.
 */
async function trackEvent({
  userId = null,
  eventType,
  feature = null,
  route = null,
  region = null,
  crop = null,
  metadata = null,
  latencyMs = null,
  statusCode = null,
}) {
  try {
    await prisma.analyticsEvent.create({
      data: {
        userId: userId || null,
        eventType: String(eventType),
        feature: feature ? String(feature) : null,
        route: route ? String(route).slice(0, 200) : null,
        region: region ? String(region) : null,
        crop: crop ? String(crop) : null,
        metadata: metadata ? JSON.stringify(redactObject(metadata)) : null,
        latencyMs: Number.isFinite(latencyMs) ? Math.round(latencyMs) : null,
        statusCode: Number.isFinite(statusCode) ? statusCode : null,
      },
    });
  } catch {
    // Non-fatal analytics write
  }
}

module.exports = {
  recordRequestMetric,
  getRuntimeMetricsSnapshot,
  logAudit,
  trackEvent,
};
