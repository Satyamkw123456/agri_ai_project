const express = require('express');
const { z } = require('zod');
const { prisma } = require('../lib/prisma');
const { authMiddleware, requireAdminAccess, requirePermission } = require('../middleware/auth');
const {
  PERMISSION_MATRIX,
  ADMIN_ROLES,
  normalizeRole,
  hasPermission,
  getPermissionsForRole,
} = require('../lib/rbac');
const { maskPhone, maskEmail, redactConversationText, isSafeHttpUrl } = require('../lib/security');
const { getRuntimeMetricsSnapshot, logAudit } = require('../lib/telemetry');
const { getAiStatus } = require('../services/aiService');
const { getConfig } = require('../config/env');
const fetchMandiPrices = require('../jobs/fetchMandiPrices');
const {
  savePrivateExportFile,
  readPrivateExportFile,
  deleteLocalFileIfPresent,
} = require('../lib/storage');
const {
  REPORT_DEFINITIONS,
  getAllowedColumns,
  queryReportRows,
  generateReportBuffer,
} = require('../services/reportService');

const router = express.Router();

// Every admin endpoint requires verified authentication AND an administrative role.
router.use(authMiddleware, requireAdminAccess);

function parsePagination(query) {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(query.limit, 10) || 20));
  return { page, limit, skip: (page - 1) * limit };
}

function parseDateWindow(query) {
  const now = new Date();
  const days = Math.min(365, Math.max(1, parseInt(query.days, 10) || 30));
  const from = query.from ? new Date(String(query.from)) : new Date(now.getTime() - days * 86400000);
  const to = query.to ? new Date(String(query.to)) : now;
  if (Number.isNaN(from.getTime())) return { from: new Date(now.getTime() - 30 * 86400000), to: now, days: 30 };
  if (Number.isNaN(to.getTime())) return { from, to: now, days };
  return { from, to, days };
}

function buildDailyBuckets(records, field = 'createdAt') {
  const counts = new Map();
  for (const r of records) {
    const dt = new Date(r[field]);
    if (Number.isNaN(dt.getTime())) continue;
    const key = dt.toISOString().slice(0, 10);
    counts.set(key, (counts.get(key) || 0) + 1);
  }
  return Array.from(counts.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([date, count]) => ({ date, count }));
}

// ============================================
// 0. SESSION & PERMISSIONS METADATA
// ============================================
router.get('/me', (req, res) => {
  const role = normalizeRole(req.user.role);
  res.json({
    userId: req.user.userId,
    role,
    permissions: getPermissionsForRole(role),
  });
});

// ============================================
// 1. OVERVIEW & LEGACY /stats
// ============================================
async function buildOverviewPayload(query) {
  const { from, to, days } = parseDateWindow(query);
  const since24h = new Date(Date.now() - 86400000);
  const since7d = new Date(Date.now() - 7 * 86400000);
  const since30d = new Date(Date.now() - 30 * 86400000);

  const [
    totalUsers,
    newRegistrations,
    dau,
    wau,
    mau,
    totalFarms,
    totalScans,
    completedScans,
    failedScans,
    pendingReviews,
    totalChats,
    advisorQueriesWindow,
    openSupportRequests,
    lastMandiSetting,
    weatherCacheCount,
    recentUsers,
    recentScans,
    recentActions,
    registrationsRaw,
    scansRaw,
    farmsGrouped,
  ] = await Promise.all([
    prisma.user.count(),
    prisma.user.count({ where: { createdAt: { gte: from, lte: to } } }),
    prisma.user.count({ where: { lastActiveAt: { gte: since24h } } }),
    prisma.user.count({ where: { lastActiveAt: { gte: since7d } } }),
    prisma.user.count({ where: { lastActiveAt: { gte: since30d } } }),
    prisma.farm.count({ where: { status: 'active' } }),
    prisma.scan.count(),
    prisma.scan.count({ where: { status: 'completed' } }),
    prisma.scan.count({ where: { status: 'failed' } }),
    prisma.scan.count({ where: { reviewStatus: 'unreviewed', status: 'completed' } }),
    prisma.chat.count(),
    prisma.chatMessage.count({ where: { role: 'user', createdAt: { gte: from, lte: to } } }),
    prisma.contactSubmission.count({ where: { status: { in: ['new', 'in_progress'] } } }),
    prisma.systemSetting.findUnique({ where: { id: 'last_mandi_fetch' } }),
    prisma.weatherCache.count(),
    prisma.user.findMany({
      take: 6,
      orderBy: { createdAt: 'desc' },
      select: { id: true, name: true, phone: true, state: true, role: true, status: true, createdAt: true },
    }),
    prisma.scan.findMany({
      take: 6,
      orderBy: { createdAt: 'desc' },
      include: { user: { select: { name: true } } },
    }),
    prisma.auditLog.findMany({
      take: 8,
      orderBy: { createdAt: 'desc' },
      select: { id: true, actorRole: true, action: true, resourceType: true, outcome: true, createdAt: true },
    }),
    prisma.user.findMany({ where: { createdAt: { gte: from, lte: to } }, select: { createdAt: true, state: true } }),
    prisma.scan.findMany({ where: { createdAt: { gte: from, lte: to } }, select: { createdAt: true, cropType: true } }),
    prisma.farm.findMany({ where: { status: 'active' }, select: { cropType: true, user: { select: { state: true } } } }),
  ]);

  const cropCounts = new Map();
  const stateCounts = new Map();
  for (const f of farmsGrouped) {
    const c = f.cropType || 'Unspecified';
    cropCounts.set(c, (cropCounts.get(c) || 0) + 1);
    const s = f.user?.state || 'Unspecified';
    stateCounts.set(s, (stateCounts.get(s) || 0) + 1);
  }

  const config = getConfig();
  return {
    success: true,
    window: { from: from.toISOString(), to: to.toISOString(), days },
    metricDefinitions: {
      dau: 'Distinct users with lastActiveAt within the last 24 hours.',
      wau: 'Distinct users with lastActiveAt within the last 7 days.',
      mau: 'Distinct users with lastActiveAt within the last 30 days.',
    },
    stats: {
      totalUsers,
      newRegistrations,
      dau,
      wau,
      mau,
      totalFarms,
      totalScans,
      completedScans,
      failedScans,
      pendingReviews,
      totalChats,
      advisorQueriesWindow,
      openSupportRequests,
    },
    integrations: {
      ai: getAiStatus(),
      weather: config.openWeatherApiKey ? 'configured' : 'unconfigured',
      weatherCachedRegions: weatherCacheCount,
      market: config.agmarknetApiKey ? 'configured' : 'unconfigured',
      marketLastSync: lastMandiSetting?.value || null,
    },
    charts: {
      registrationsTrend: buildDailyBuckets(registrationsRaw),
      scanVolumeTrend: buildDailyBuckets(scansRaw),
      cropDistribution: Array.from(cropCounts.entries()).map(([crop, count]) => ({ crop, count })).sort((a, b) => b.count - a.count).slice(0, 10),
      regionalFarms: Array.from(stateCounts.entries()).map(([state, count]) => ({ state, count })).sort((a, b) => b.count - a.count).slice(0, 10),
    },
    recentUsers: recentUsers.map((u) => ({ ...u, phone: maskPhone(u.phone) })),
    recentScans: recentScans.map((s) => ({
      id: s.id,
      cropType: s.cropType,
      diseaseName: s.diseaseName,
      severity: s.severity,
      status: s.status,
      reviewStatus: s.reviewStatus,
      userName: s.user?.name || 'Farmer',
      createdAt: s.createdAt,
    })),
    recentActions,
  };
}

router.get('/stats', requirePermission('admin:access'), async (req, res, next) => {
  try {
    res.json(await buildOverviewPayload(req.query));
  } catch (err) {
    next(err);
  }
});

router.get('/overview', requirePermission('admin:access'), async (req, res, next) => {
  try {
    res.json(await buildOverviewPayload(req.query));
  } catch (err) {
    next(err);
  }
});

// ============================================
// 2. USER MANAGEMENT (/admin/users)
// ============================================
router.get('/users', requirePermission('users:view'), async (req, res, next) => {
  try {
    const { page, limit, skip } = parsePagination(req.query);
    const search = req.query.search ? String(req.query.search).trim() : '';
    const role = req.query.role ? String(req.query.role).trim() : '';
    const status = req.query.status ? String(req.query.status).trim() : '';
    const state = req.query.state ? String(req.query.state).trim() : '';
    const sortBy = ['createdAt', 'name', 'lastActiveAt'].includes(req.query.sortBy) ? req.query.sortBy : 'createdAt';
    const sortDir = req.query.sortDir === 'asc' ? 'asc' : 'desc';

    const where = {
      ...(role && role !== 'all' && { role }),
      ...(status && status !== 'all' && { status }),
      ...(state && state !== 'all' && { state: { contains: state, mode: 'insensitive' } }),
      ...(search && {
        OR: [
          { name: { contains: search, mode: 'insensitive' } },
          { phone: { contains: search } },
          { email: { contains: search, mode: 'insensitive' } },
          { district: { contains: search, mode: 'insensitive' } },
        ],
      }),
    };

    const canSensitive = hasPermission(req.user.role, 'users:view_sensitive');
    const [users, total] = await Promise.all([
      prisma.user.findMany({
        where,
        orderBy: { [sortBy]: sortDir },
        skip,
        take: limit,
        select: {
          id: true, name: true, phone: true, email: true, state: true, district: true,
          language: true, role: true, status: true, farmSize: true, lastActiveAt: true, createdAt: true,
          _count: { select: { farms: true, scans: true, chats: true } },
        },
      }),
      prisma.user.count({ where }),
    ]);

    res.json({
      users: users.map((u) => ({
        ...u,
        phone: canSensitive ? u.phone : maskPhone(u.phone),
        email: canSensitive ? u.email : maskEmail(u.email),
      })),
      pagination: { page, limit, total, pages: Math.max(1, Math.ceil(total / limit)) },
    });
  } catch (err) {
    next(err);
  }
});

router.patch('/users/:id/status', requirePermission('users:suspend'), async (req, res, next) => {
  try {
    const schema = z.object({
      status: z.enum(['active', 'suspended']),
      reason: z.string().trim().min(3, 'Reason is required for status changes').max(400),
    });
    const parsed = schema.parse(req.body || {});
    if (req.params.id === req.user.userId && parsed.status === 'suspended') {
      return res.status(400).json({ error: 'Administrators cannot suspend their own account.' });
    }

    const updated = await prisma.user.update({
      where: { id: req.params.id },
      data: { status: parsed.status },
      select: { id: true, name: true, role: true, status: true },
    });

    if (parsed.status === 'suspended') {
      await prisma.refreshToken.updateMany({
        where: { userId: updated.id, revokedAt: null },
        data: { revokedAt: new Date() },
      });
    }

    await logAudit({
      actorId: req.user.userId,
      actorRole: req.user.role,
      action: parsed.status === 'suspended' ? 'USER_SUSPENDED' : 'USER_REACTIVATED',
      resourceType: 'user',
      resourceId: updated.id,
      reason: parsed.reason,
      correlationId: req.correlationId,
      ipAddress: req.ip,
    });

    res.json({ success: true, user: updated });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return res.status(400).json({ error: err.issues[0]?.message || 'Validation failed' });
    }
    next(err);
  }
});

router.patch('/users/:id/role', requirePermission('users:manage_roles'), async (req, res, next) => {
  try {
    const allowedRoles = ['farmer', ...Array.from(ADMIN_ROLES)];
    const schema = z.object({
      role: z.string().trim(),
      reason: z.string().trim().min(3, 'Reason required for role change').max(400),
    });
    const parsed = schema.parse(req.body || {});
    const normalized = normalizeRole(parsed.role);
    if (!allowedRoles.includes(normalized)) {
      return res.status(400).json({ error: `Invalid role. Allowed: ${allowedRoles.join(', ')}` });
    }
    if (req.params.id === req.user.userId && normalized !== 'super_admin') {
      return res.status(400).json({ error: 'Cannot downgrade your own super_admin role.' });
    }

    const updated = await prisma.user.update({
      where: { id: req.params.id },
      data: { role: normalized },
      select: { id: true, name: true, role: true, status: true },
    });

    await logAudit({
      actorId: req.user.userId,
      actorRole: req.user.role,
      action: 'USER_ROLE_UPDATED',
      resourceType: 'user',
      resourceId: updated.id,
      reason: parsed.reason,
      metadata: { newRole: normalized },
      correlationId: req.correlationId,
      ipAddress: req.ip,
    });

    res.json({ success: true, user: updated });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return res.status(400).json({ error: err.issues[0]?.message || 'Validation failed' });
    }
    next(err);
  }
});

// Support requests queue (ContactSubmission)
router.get('/support', requirePermission('support:manage'), async (req, res, next) => {
  try {
    const { page, limit, skip } = parsePagination(req.query);
    const status = req.query.status ? String(req.query.status).trim() : '';
    const where = status && status !== 'all' ? { status } : {};
    const [submissions, total] = await Promise.all([
      prisma.contactSubmission.findMany({ where, orderBy: { submittedAt: 'desc' }, skip, take: limit }),
      prisma.contactSubmission.count({ where }),
    ]);
    res.json({ submissions, pagination: { page, limit, total, pages: Math.max(1, Math.ceil(total / limit)) } });
  } catch (err) {
    next(err);
  }
});

router.patch('/support/:id', requirePermission('support:manage'), async (req, res, next) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (!Number.isFinite(id)) return res.status(400).json({ error: 'Invalid submission id' });
    const status = ['new', 'in_progress', 'resolved', 'closed'].includes(req.body?.status) ? req.body.status : 'in_progress';
    const note = req.body?.resolutionNote ? String(req.body.resolutionNote).trim().slice(0, 1000) : undefined;

    const updated = await prisma.contactSubmission.update({
      where: { id },
      data: {
        status,
        assignedToId: req.user.userId,
        ...(note !== undefined && { resolutionNote: note }),
        ...(status === 'resolved' || status === 'closed' ? { resolvedAt: new Date() } : {}),
      },
    });
    await logAudit({
      actorId: req.user.userId,
      actorRole: req.user.role,
      action: 'SUPPORT_REQUEST_UPDATED',
      resourceType: 'contact_submission',
      resourceId: id,
      metadata: { status },
      correlationId: req.correlationId,
    });
    res.json({ success: true, submission: updated });
  } catch (err) {
    next(err);
  }
});

// ============================================
// 3. FARM MANAGEMENT (/admin/farms — aggregated privacy default)
// ============================================
router.get('/farms', requirePermission('farms:view'), async (req, res, next) => {
  try {
    const { page, limit, skip } = parsePagination(req.query);
    const crop = req.query.crop ? String(req.query.crop).trim() : '';
    const state = req.query.state ? String(req.query.state).trim() : '';
    const status = req.query.status ? String(req.query.status).trim() : '';
    const search = req.query.search ? String(req.query.search).trim() : '';
    const canPrecise = hasPermission(req.user.role, 'farms:view_precise');

    const where = {
      ...(crop && { cropType: { contains: crop, mode: 'insensitive' } }),
      ...(status && status !== 'all' && { status }),
      ...(state && { user: { state: { contains: state, mode: 'insensitive' } } }),
      ...(search && {
        OR: [
          { name: { contains: search, mode: 'insensitive' } },
          { cropType: { contains: search, mode: 'insensitive' } },
          { locationLabel: { contains: search, mode: 'insensitive' } },
        ],
      }),
    };

    const [farms, total, allForAgg] = await Promise.all([
      prisma.farm.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
        include: {
          user: { select: { name: true, state: true, district: true } },
          _count: { select: { scans: true, calendarEvents: true } },
        },
      }),
      prisma.farm.count({ where }),
      prisma.farm.findMany({ select: { cropType: true, area: true, user: { select: { state: true } } } }),
    ]);

    const byState = {};
    const byCrop = {};
    for (const f of allForAgg) {
      const s = f.user?.state || 'Unspecified';
      const c = f.cropType || 'Unspecified';
      byState[s] = (byState[s] || 0) + 1;
      byCrop[c] = (byCrop[c] || 0) + 1;
    }

    res.json({
      farms: farms.map((f) => ({
        id: f.id,
        name: f.name,
        cropType: f.cropType,
        area: f.area,
        areaUnit: f.areaUnit,
        status: f.status,
        locationLabel: f.locationLabel || [f.user?.district, f.user?.state].filter(Boolean).join(', ') || 'Unspecified',
        state: f.user?.state || 'Unspecified',
        district: f.user?.district || 'Unspecified',
        farmerName: f.user?.name || 'Farmer',
        // Protect precise farm coordinates by default
        latitude: canPrecise ? f.latitude : f.latitude != null ? Number(f.latitude.toFixed(1)) : null,
        longitude: canPrecise ? f.longitude : f.longitude != null ? Number(f.longitude.toFixed(1)) : null,
        coordinatesRounded: !canPrecise,
        _count: f._count,
        createdAt: f.createdAt,
      })),
      aggregations: {
        byState: Object.entries(byState).map(([stateName, count]) => ({ state: stateName, count })).sort((a, b) => b.count - a.count),
        byCrop: Object.entries(byCrop).map(([cropName, count]) => ({ crop: cropName, count })).sort((a, b) => b.count - a.count),
      },
      pagination: { page, limit, total, pages: Math.max(1, Math.ceil(total / limit)) },
    });
  } catch (err) {
    next(err);
  }
});

// ============================================
// 4. CROP AI & EXPERT REVIEW (/admin/scans)
// ============================================
router.get('/scans', requirePermission('scans:view'), async (req, res, next) => {
  try {
    const { page, limit, skip } = parsePagination(req.query);
    const status = req.query.status ? String(req.query.status).trim() : '';
    const reviewStatus = req.query.reviewStatus ? String(req.query.reviewStatus).trim() : '';
    const crop = req.query.crop ? String(req.query.crop).trim() : '';

    const where = {
      ...(status && status !== 'all' && { status }),
      ...(reviewStatus && reviewStatus !== 'all' && { reviewStatus }),
      ...(crop && { cropType: { contains: crop, mode: 'insensitive' } }),
    };

    const [scans, total, reviewed] = await Promise.all([
      prisma.scan.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
        include: { user: { select: { name: true, state: true } } },
      }),
      prisma.scan.count({ where }),
      prisma.scan.findMany({
        where: { reviewStatus: { in: ['confirmed', 'corrected'] } },
        select: { reviewStatus: true },
      }),
    ]);

    // Calculate accuracy STRICTLY from labeled expert-reviewed sample (never from confidence!)
    const sampleSize = reviewed.length;
    const confirmedCount = reviewed.filter((r) => r.reviewStatus === 'confirmed').length;
    const measuredAccuracyPercent =
      sampleSize > 0 ? Number(((confirmedCount / sampleSize) * 100).toFixed(1)) : null;

    res.json({
      scans: scans.map((s) => ({
        id: s.id,
        cropType: s.cropType,
        diseaseName: s.diseaseName,
        confidence: s.confidence,
        severity: s.severity,
        status: s.status,
        reviewStatus: s.reviewStatus,
        confirmedDisease: s.confirmedDisease,
        correctionReason: s.correctionReason,
        userFeedback: s.userFeedback,
        provider: s.provider,
        modelVersion: s.modelVersion,
        farmerName: s.user?.name || 'Farmer',
        state: s.user?.state || 'Unspecified',
        createdAt: s.createdAt,
        reviewedAt: s.reviewedAt,
      })),
      evaluation: {
        method: 'Expert-confirmed scans / (confirmed + corrected scans). Does NOT use model confidence.',
        labeledSampleSize: sampleSize,
        confirmedCount,
        correctedCount: sampleSize - confirmedCount,
        measuredAccuracyPercent,
      },
      pagination: { page, limit, total, pages: Math.max(1, Math.ceil(total / limit)) },
    });
  } catch (err) {
    next(err);
  }
});

router.patch('/scans/:id/review', requirePermission('scans:review'), async (req, res, next) => {
  try {
    const schema = z.object({
      reviewStatus: z.enum(['confirmed', 'corrected', 'rejected']),
      confirmedDisease: z.string().trim().max(150).optional(),
      correctionReason: z.string().trim().max(500).optional(),
    });
    const parsed = schema.parse(req.body || {});
    if (parsed.reviewStatus === 'corrected' && !parsed.confirmedDisease) {
      return res.status(400).json({ error: 'Confirmed finding is required when correcting a prediction.' });
    }

    const updated = await prisma.scan.update({
      where: { id: req.params.id },
      data: {
        reviewStatus: parsed.reviewStatus,
        confirmedDisease: parsed.confirmedDisease || null,
        correctionReason: parsed.correctionReason || null,
        reviewedById: req.user.userId,
        reviewedAt: new Date(),
      },
    });

    await logAudit({
      actorId: req.user.userId,
      actorRole: req.user.role,
      action: 'SCAN_EXPERT_REVIEWED',
      resourceType: 'scan',
      resourceId: updated.id,
      reason: parsed.correctionReason || parsed.reviewStatus,
      metadata: { reviewStatus: parsed.reviewStatus, confirmedDisease: parsed.confirmedDisease },
      correlationId: req.correlationId,
    });

    res.json({ success: true, scan: updated });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return res.status(400).json({ error: err.issues[0]?.message || 'Validation failed' });
    }
    next(err);
  }
});

// ============================================
// 5. KISAN AI ADVISOR (/admin/advisor — redacted excerpts!)
// ============================================
router.get('/advisor', requirePermission('advisor:view'), async (req, res, next) => {
  try {
    const canRedacted = hasPermission(req.user.role, 'advisor:review_redacted');
    const flaggedOnly = req.query.flagged === 'true';

    const [totalChats, totalMessages, upCount, downCount, flaggedCount, recentAssistant] =
      await Promise.all([
        prisma.chat.count(),
        prisma.chatMessage.count({ where: { role: 'assistant' } }),
        prisma.chatMessage.count({ where: { role: 'assistant', feedback: 'up' } }),
        prisma.chatMessage.count({ where: { role: 'assistant', feedback: 'down' } }),
        prisma.chatMessage.count({ where: { role: 'assistant', flagged: true } }),
        prisma.chatMessage.findMany({
          where: { role: 'assistant', ...(flaggedOnly && { flagged: true }) },
          orderBy: { createdAt: 'desc' },
          take: 30,
          select: {
            id: true, provider: true, latencyMs: true, feedback: true, flagged: true,
            flagReason: true, content: true, toolsUsed: true, createdAt: true,
          },
        }),
      ]);

    const latencies = recentAssistant.map((m) => m.latencyMs).filter((n) => Number.isFinite(n));
    const avgLatencyMs = latencies.length ? Math.round(latencies.reduce((a, b) => a + b, 0) / latencies.length) : null;

    res.json({
      providerStatus: getAiStatus(),
      metrics: {
        totalChats,
        totalAssistantResponses: totalMessages,
        avgLatencyMs,
        positiveFeedback: upCount,
        negativeFeedback: downCount,
        flaggedResponses: flaggedCount,
      },
      // Raw private conversations are NEVER exposed; only redacted excerpts for authorized roles
      samples: canRedacted
        ? recentAssistant.map((m) => ({
            id: m.id,
            provider: m.provider || 'Not recorded',
            latencyMs: m.latencyMs,
            feedback: m.feedback,
            flagged: m.flagged,
            flagReason: m.flagReason,
            redactedExcerpt: redactConversationText(m.content).slice(0, 220),
            createdAt: m.createdAt,
          }))
        : [],
    });
  } catch (err) {
    next(err);
  }
});

// ============================================
// 6. WEATHER OPERATIONS (/admin/weather)
// ============================================
router.get('/weather', requirePermission('weather:view'), async (req, res, next) => {
  try {
    const config = getConfig();
    const caches = await prisma.weatherCache.findMany({
      orderBy: { fetchedAt: 'desc' },
      take: 100,
    });
    const staleThreshold = Date.now() - 60 * 60 * 1000;
    const staleCount = caches.filter((c) => new Date(c.fetchedAt).getTime() < staleThreshold).length;
    const failedCount = caches.filter((c) => c.errorCount > 0).length;

    res.json({
      providerConfigured: Boolean(config.openWeatherApiKey),
      provider: 'OpenWeatherMap',
      summary: {
        cachedRegions: caches.length,
        staleRegions: staleCount,
        regionsWithErrors: failedCount,
      },
      regions: caches.map((c) => ({
        id: c.id,
        grid: `${c.latKey.toFixed(2)}, ${c.lonKey.toFixed(2)}`,
        provider: c.provider,
        errorCount: c.errorCount,
        lastError: c.lastError,
        fetchedAt: c.fetchedAt,
        isStale: new Date(c.fetchedAt).getTime() < staleThreshold,
      })),
    });
  } catch (err) {
    next(err);
  }
});

// ============================================
// 7. PLATFORM ALERTS (/admin/alerts)
// ============================================
router.get('/alerts', requirePermission('alerts:view'), async (req, res, next) => {
  try {
    const alerts = await prisma.platformAlert.findMany({ orderBy: { createdAt: 'desc' }, take: 100 });
    res.json({ alerts });
  } catch (err) {
    next(err);
  }
});

const alertSchema = z.object({
  title: z.string().trim().min(3).max(160),
  description: z.string().trim().min(5).max(1500),
  sourceType: z.enum(['official_warning', 'platform_suggestion']),
  sourceName: z.string().trim().max(120).optional().nullable(),
  state: z.string().trim().max(80).optional().nullable(),
  district: z.string().trim().max(80).optional().nullable(),
  crop: z.string().trim().max(80).optional().nullable(),
  severity: z.enum(['info', 'low', 'medium', 'high', 'critical']),
  expiresAt: z.string().trim().optional().nullable(),
});

router.post('/alerts', requirePermission('alerts:create'), async (req, res, next) => {
  try {
    const parsed = alertSchema.parse(req.body || {});
    const alert = await prisma.platformAlert.create({
      data: {
        ...parsed,
        expiresAt: parsed.expiresAt ? new Date(parsed.expiresAt) : null,
        status: 'draft',
        createdById: req.user.userId,
      },
    });
    await logAudit({
      actorId: req.user.userId,
      actorRole: req.user.role,
      action: 'ALERT_CREATED',
      resourceType: 'platform_alert',
      resourceId: alert.id,
      correlationId: req.correlationId,
    });
    res.status(201).json({ success: true, alert });
  } catch (err) {
    if (err instanceof z.ZodError) return res.status(400).json({ error: err.issues[0]?.message || 'Invalid alert' });
    next(err);
  }
});

router.patch('/alerts/:id', requirePermission('alerts:view'), async (req, res, next) => {
  try {
    const targetStatus = req.body?.status;
    if (!['draft', 'approved', 'published', 'expired'].includes(targetStatus)) {
      return res.status(400).json({ error: 'Invalid status transition' });
    }
    if (targetStatus === 'approved' && !hasPermission(req.user.role, 'alerts:approve')) {
      return res.status(403).json({ error: 'Insufficient permissions to approve alerts' });
    }
    if (targetStatus === 'published' && !hasPermission(req.user.role, 'alerts:publish')) {
      return res.status(403).json({ error: 'Insufficient permissions to publish alerts' });
    }

    const existing = await prisma.platformAlert.findUnique({ where: { id: req.params.id } });
    if (!existing) return res.status(404).json({ error: 'Alert not found' });

    let deliveryCount = existing.deliveryCount;
    const updated = await prisma.platformAlert.update({
      where: { id: existing.id },
      data: {
        status: targetStatus,
        ...(targetStatus === 'approved' && { approvedById: req.user.userId }),
        ...(targetStatus === 'published' && { publishedAt: new Date() }),
      },
    });

    // Deliver in-app notifications when transitioning to published
    if (targetStatus === 'published' && existing.status !== 'published') {
      const targetUsers = await prisma.user.findMany({
        where: {
          status: 'active',
          role: 'farmer',
          ...(updated.state ? { state: { equals: updated.state, mode: 'insensitive' } } : {}),
        },
        select: { id: true },
        take: 1000,
      });
      if (targetUsers.length > 0) {
        await prisma.userNotification.createMany({
          data: targetUsers.map((u) => ({
            userId: u.id,
            alertId: updated.id,
            type: updated.sourceType === 'official_warning' ? 'weather' : 'pest',
            title: updated.title,
            body: updated.description,
            linkUrl: '/dashboard/weather',
          })),
        });
        deliveryCount = targetUsers.length;
        await prisma.platformAlert.update({ where: { id: updated.id }, data: { deliveryCount } });
      }
    }

    await logAudit({
      actorId: req.user.userId,
      actorRole: req.user.role,
      action: `ALERT_${targetStatus.toUpperCase()}`,
      resourceType: 'platform_alert',
      resourceId: updated.id,
      correlationId: req.correlationId,
    });
    res.json({ success: true, alert: { ...updated, deliveryCount } });
  } catch (err) {
    next(err);
  }
});

// ============================================
// 8. MARKET DATA MANAGEMENT (/admin/market)
// ============================================
router.get('/market', requirePermission('market:view'), async (req, res, next) => {
  try {
    const { page, limit, skip } = parsePagination(req.query);
    const search = req.query.search ? String(req.query.search).trim() : '';
    const where = search
      ? {
          OR: [
            { crop: { contains: search, mode: 'insensitive' } },
            { mandi: { contains: search, mode: 'insensitive' } },
            { state: { contains: search, mode: 'insensitive' } },
          ],
        }
      : {};
    const [prices, total, lastSync] = await Promise.all([
      prisma.mandiPrice.findMany({ where, orderBy: { fetchedAt: 'desc' }, skip, take: limit }),
      prisma.mandiPrice.count({ where }),
      prisma.systemSetting.findUnique({ where: { id: 'last_mandi_fetch' } }),
    ]);

    res.json({
      prices,
      lastSync: lastSync?.value || null,
      agmarknetConfigured: Boolean(getConfig().agmarknetApiKey),
      pagination: { page, limit, total, pages: Math.max(1, Math.ceil(total / limit)) },
    });
  } catch (err) {
    next(err);
  }
});

router.patch('/market/:id', requirePermission('market:edit'), async (req, res, next) => {
  try {
    const schema = z.object({
      price: z.coerce.number().finite().positive('Price must be positive'),
      unit: z.string().trim().max(40).optional(),
      correctionReason: z.string().trim().min(3, 'Correction reason is required').max(400),
    });
    const parsed = schema.parse(req.body || {});
    const existing = await prisma.mandiPrice.findUnique({ where: { id: req.params.id } });
    if (!existing) return res.status(404).json({ error: 'Price record not found' });

    const updated = await prisma.mandiPrice.update({
      where: { id: existing.id },
      data: {
        prevPrice: existing.price,
        price: parsed.price,
        ...(parsed.unit && { unit: parsed.unit }),
        // Manually corrected entries are NEVER labeled as live data
        dataStatus: 'manual',
        source: 'manual',
        correctionReason: parsed.correctionReason,
        updatedById: req.user.userId,
        fetchedAt: new Date(),
      },
    });

    await logAudit({
      actorId: req.user.userId,
      actorRole: req.user.role,
      action: 'MARKET_PRICE_CORRECTED',
      resourceType: 'mandi_price',
      resourceId: updated.id,
      reason: parsed.correctionReason,
      metadata: { oldPrice: existing.price, newPrice: parsed.price },
      correlationId: req.correlationId,
    });
    res.json({ success: true, price: updated });
  } catch (err) {
    if (err instanceof z.ZodError) return res.status(400).json({ error: err.issues[0]?.message || 'Validation failed' });
    next(err);
  }
});

router.post('/market/sync', requirePermission('system:retry'), async (req, res, next) => {
  try {
    const result = await fetchMandiPrices();
    await logAudit({
      actorId: req.user.userId,
      actorRole: req.user.role,
      action: 'MARKET_SYNC_TRIGGERED',
      resourceType: 'job',
      resourceId: 'fetchMandiPrices',
      outcome: result.error ? 'failure' : 'success',
      metadata: result,
      correlationId: req.correlationId,
    });
    res.json({ success: !result.error, result });
  } catch (err) {
    next(err);
  }
});

// ============================================
// 9. CONTENT & SCHEMES CMS (/admin/content)
// ============================================
router.get('/content', requirePermission('content:view'), async (req, res, next) => {
  try {
    const [schemes, items, revisions] = await Promise.all([
      prisma.governmentScheme.findMany({ orderBy: { updatedAt: 'desc' }, take: 100 }),
      prisma.contentItem.findMany({ orderBy: { updatedAt: 'desc' }, take: 100 }),
      prisma.contentRevision.findMany({ orderBy: { createdAt: 'desc' }, take: 30 }),
    ]);
    res.json({ schemes, items, revisions });
  } catch (err) {
    next(err);
  }
});

const schemeCmsSchema = z.object({
  slug: z.string().trim().min(2).max(120).regex(/^[a-z0-9-]+$/),
  name: z.string().trim().min(2).max(200),
  shortName: z.string().trim().max(80).optional().nullable(),
  description: z.string().trim().min(5).max(2000),
  scope: z.enum(['national', 'state']),
  state: z.string().trim().max(80).optional().nullable(),
  cropCategories: z.string().trim().max(200).optional().nullable(),
  eligibilitySummary: z.string().trim().min(5).max(1500),
  benefits: z.string().trim().min(5).max(1500),
  applicationSteps: z.string().trim().max(1500).optional().nullable(),
  officialSourceUrl: z.string().trim().max(500).optional().nullable(),
  applicationUrl: z.string().trim().max(500).optional().nullable(),
});

router.post('/content/schemes', requirePermission('content:create'), async (req, res, next) => {
  try {
    const parsed = schemeCmsSchema.parse(req.body || {});
    if (!isSafeHttpUrl(parsed.officialSourceUrl) || !isSafeHttpUrl(parsed.applicationUrl)) {
      return res.status(400).json({ error: 'Only http/https URLs are permitted.' });
    }
    const created = await prisma.governmentScheme.create({
      data: {
        ...parsed,
        status: 'draft',
        version: 1,
        lastReviewedAt: new Date(),
        createdById: req.user.userId,
      },
    });
    await prisma.contentRevision.create({
      data: {
        contentType: 'scheme',
        contentId: created.id,
        version: 1,
        title: created.name,
        snapshot: JSON.stringify(created),
        changedById: req.user.userId,
        changeNote: 'Initial draft created',
      },
    });
    await logAudit({
      actorId: req.user.userId,
      actorRole: req.user.role,
      action: 'SCHEME_CREATED',
      resourceType: 'government_scheme',
      resourceId: created.id,
      correlationId: req.correlationId,
    });
    res.status(201).json({ success: true, scheme: created });
  } catch (err) {
    if (err instanceof z.ZodError) return res.status(400).json({ error: err.issues[0]?.message || 'Validation failed' });
    next(err);
  }
});

router.patch('/content/schemes/:id/status', requirePermission('content:view'), async (req, res, next) => {
  try {
    const status = req.body?.status;
    if (!['draft', 'in_review', 'published', 'archived'].includes(status)) {
      return res.status(400).json({ error: 'Invalid status' });
    }
    if (status === 'published' && !hasPermission(req.user.role, 'content:publish')) {
      return res.status(403).json({ error: 'Only authorized publishers can publish schemes.' });
    }
    const existing = await prisma.governmentScheme.findUnique({ where: { id: req.params.id } });
    if (!existing) return res.status(404).json({ error: 'Scheme not found' });

    const updated = await prisma.governmentScheme.update({
      where: { id: existing.id },
      data: {
        status,
        version: { increment: 1 },
        lastReviewedAt: new Date(),
        ...(status === 'published' && { approvedById: req.user.userId }),
      },
    });
    await prisma.contentRevision.create({
      data: {
        contentType: 'scheme',
        contentId: updated.id,
        version: updated.version,
        title: updated.name,
        snapshot: JSON.stringify(updated),
        changedById: req.user.userId,
        changeNote: `Status changed to ${status}`,
      },
    });
    await logAudit({
      actorId: req.user.userId,
      actorRole: req.user.role,
      action: `SCHEME_${status.toUpperCase()}`,
      resourceType: 'government_scheme',
      resourceId: updated.id,
      correlationId: req.correlationId,
    });
    res.json({ success: true, scheme: updated });
  } catch (err) {
    next(err);
  }
});

const contentItemSchema = z.object({
  slug: z.string().trim().min(2).max(120).regex(/^[a-z0-9-]+$/),
  type: z.enum(['article', 'faq', 'advisory', 'help']),
  title: z.string().trim().min(2).max(200),
  summary: z.string().trim().max(500).optional().nullable(),
  body: z.string().trim().min(5).max(10000),
  category: z.string().trim().max(80).optional().nullable(),
  region: z.string().trim().max(80).optional().nullable(),
  cropCategory: z.string().trim().max(80).optional().nullable(),
  officialSourceUrl: z.string().trim().max(500).optional().nullable(),
});

router.post('/content/items', requirePermission('content:create'), async (req, res, next) => {
  try {
    const parsed = contentItemSchema.parse(req.body || {});
    if (!isSafeHttpUrl(parsed.officialSourceUrl)) {
      return res.status(400).json({ error: 'Only http/https URLs are permitted.' });
    }
    const created = await prisma.contentItem.create({
      data: { ...parsed, status: 'draft', version: 1, createdById: req.user.userId },
    });
    await prisma.contentRevision.create({
      data: {
        contentType: created.type,
        contentId: created.id,
        version: 1,
        title: created.title,
        snapshot: JSON.stringify(created),
        changedById: req.user.userId,
        changeNote: 'Initial draft created',
      },
    });
    res.status(201).json({ success: true, item: created });
  } catch (err) {
    if (err instanceof z.ZodError) return res.status(400).json({ error: err.issues[0]?.message || 'Validation failed' });
    next(err);
  }
});

router.patch('/content/items/:id/status', requirePermission('content:view'), async (req, res, next) => {
  try {
    const status = req.body?.status;
    if (!['draft', 'in_review', 'published', 'archived'].includes(status)) {
      return res.status(400).json({ error: 'Invalid status' });
    }
    if (status === 'published' && !hasPermission(req.user.role, 'content:publish')) {
      return res.status(403).json({ error: 'Insufficient permissions to publish content.' });
    }
    const updated = await prisma.contentItem.update({
      where: { id: req.params.id },
      data: {
        status,
        version: { increment: 1 },
        ...(status === 'published' && { publishedAt: new Date(), approvedById: req.user.userId }),
      },
    });
    await prisma.contentRevision.create({
      data: {
        contentType: updated.type,
        contentId: updated.id,
        version: updated.version,
        title: updated.title,
        snapshot: JSON.stringify(updated),
        changedById: req.user.userId,
        changeNote: `Status changed to ${status}`,
      },
    });
    res.json({ success: true, item: updated });
  } catch (err) {
    next(err);
  }
});

// ============================================
// 10. ANALYTICS & BI (/admin/analytics)
// ============================================
router.get('/analytics', requirePermission('analytics:view'), async (req, res, next) => {
  try {
    const { from, to, days } = parseDateWindow(req.query);
    const region = req.query.region ? String(req.query.region).trim() : '';
    const crop = req.query.crop ? String(req.query.crop).trim() : '';

    const since24h = new Date(Date.now() - 86400000);
    const since7d = new Date(Date.now() - 7 * 86400000);
    const since30d = new Date(Date.now() - 30 * 86400000);
    const prevTo = new Date(from.getTime() - 1);
    const prevFrom = new Date(from.getTime() - days * 86400000);

    const [
      users,
      dau,
      wau,
      mau,
      scans,
      events,
      yieldCount,
      calendarCount,
      farms,
      prevUsersCount,
      prevScansCount,
      prevEventsCount,
      prevYieldCount,
      prevCalendarCount,
    ] = await Promise.all([
      prisma.user.findMany({
        where: {
          createdAt: { gte: from, lte: to },
          ...(region && { state: { contains: region, mode: 'insensitive' } }),
        },
        select: { state: true, language: true, createdAt: true },
      }),
      prisma.user.count({ where: { lastActiveAt: { gte: since24h } } }),
      prisma.user.count({ where: { lastActiveAt: { gte: since7d } } }),
      prisma.user.count({ where: { lastActiveAt: { gte: since30d } } }),
      prisma.scan.findMany({
        where: {
          createdAt: { gte: from, lte: to },
          ...(crop && { cropType: { contains: crop, mode: 'insensitive' } }),
        },
        select: { cropType: true, diseaseName: true, status: true, reviewStatus: true, createdAt: true },
      }),
      prisma.analyticsEvent.findMany({
        where: {
          createdAt: { gte: from, lte: to },
          ...(region && { region: { contains: region, mode: 'insensitive' } }),
          ...(crop && { crop: { contains: crop, mode: 'insensitive' } }),
        },
        select: { eventType: true, feature: true, createdAt: true, latencyMs: true },
      }),
      prisma.yieldEstimate.count({ where: { createdAt: { gte: from, lte: to } } }),
      prisma.calendarEvent.count({ where: { createdAt: { gte: from, lte: to } } }),
      prisma.farm.findMany({
        where: { status: 'active', ...(crop && { cropType: { contains: crop, mode: 'insensitive' } }) },
        select: { cropType: true, createdAt: true, user: { select: { state: true } } },
      }),
      prisma.user.count({
        where: {
          createdAt: { gte: prevFrom, lte: prevTo },
          ...(region && { state: { contains: region, mode: 'insensitive' } }),
        },
      }),
      prisma.scan.count({
        where: {
          createdAt: { gte: prevFrom, lte: prevTo },
          ...(crop && { cropType: { contains: crop, mode: 'insensitive' } }),
        },
      }),
      prisma.analyticsEvent.count({
        where: {
          createdAt: { gte: prevFrom, lte: prevTo },
          ...(region && { region: { contains: region, mode: 'insensitive' } }),
          ...(crop && { crop: { contains: crop, mode: 'insensitive' } }),
        },
      }),
      prisma.yieldEstimate.count({ where: { createdAt: { gte: prevFrom, lte: prevTo } } }),
      prisma.calendarEvent.count({ where: { createdAt: { gte: prevFrom, lte: prevTo } } }),
    ]);

    const languageMap = {};
    const regionMap = {};
    users.forEach((u) => {
      languageMap[u.language || 'en'] = (languageMap[u.language || 'en'] || 0) + 1;
      const s = u.state || 'Unspecified';
      regionMap[s] = (regionMap[s] || 0) + 1;
    });

    const cropMap = {};
    const diseaseMap = {};
    let completedScans = 0;
    scans.forEach((s) => {
      if (s.status === 'completed') completedScans += 1;
      cropMap[s.cropType || 'Unknown'] = (cropMap[s.cropType || 'Unknown'] || 0) + 1;
      if (s.diseaseName) diseaseMap[s.diseaseName] = (diseaseMap[s.diseaseName] || 0) + 1;
    });

    const featureMap = {};
    let voiceFailures = 0;
    let mapBoundarySaves = 0;
    let farmSyncOk = 0;
    let farmSyncFailures = 0;
    let yieldRecalculations = 0;
    events.forEach((e) => {
      const f = e.feature || e.eventType;
      featureMap[f] = (featureMap[f] || 0) + 1;
      if (e.eventType === 'voice_failed') voiceFailures += 1;
      if (e.eventType === 'map_boundary_saved') mapBoundarySaves += 1;
      if (e.eventType === 'farm_sync_ok') farmSyncOk += 1;
      if (e.eventType === 'farm_sync_failed') farmSyncFailures += 1;
      if (e.eventType === 'yield_recalculated') yieldRecalculations += 1;
    });

    const config = getConfig();
    const aiStatus = getAiStatus();
    const hasConfiguredAi =
      String(aiStatus.primary || '').startsWith('configured') ||
      String(aiStatus.vision || '').startsWith('configured') ||
      String(aiStatus.fallback || '').startsWith('configured');
    const mappedFarmsCount = await prisma.farm.count({ where: { status: 'active', polygon: { not: null } } });

    res.json({
      window: { from: from.toISOString(), to: to.toISOString(), days },
      previousPeriod: {
        from: prevFrom.toISOString(),
        to: prevTo.toISOString(),
        days,
        newUsers: prevUsersCount,
        totalScans: prevScansCount,
        trackedEvents: prevEventsCount,
        yieldEstimatorSaves: prevYieldCount,
        calendarEventsCreated: prevCalendarCount,
      },
      generatedAt: new Date().toISOString(),
      definitions: {
        activeUsers: 'Distinct accounts whose lastActiveAt falls within 24h (DAU), 7d (WAU), or 30d (MAU).',
        scanCompletionRate: 'Percentage of scans in selected window with status=completed.',
        observedVsConfirmed: 'Disease counts reflect AI predictions unless flagged reviewStatus=confirmed by an expert.',
      },
      userAnalytics: {
        newUsers: users.length,
        dau,
        wau,
        mau,
        registrationsTrend: buildDailyBuckets(users),
        byLanguage: Object.entries(languageMap).map(([language, count]) => ({ language, count })),
        byRegion: Object.entries(regionMap).map(([state, count]) => ({ state, count })).sort((a, b) => b.count - a.count),
      },
      agriculturalAnalytics: {
        activeFarms: farms.length,
        mappedFarmsCount,
        totalScans: scans.length,
        scanCompletionRatePercent: scans.length ? Number(((completedScans / scans.length) * 100).toFixed(1)) : null,
        yieldEstimatorSaves: yieldCount,
        calendarEventsCreated: calendarCount,
        scanTrend: buildDailyBuckets(scans),
        byCrop: Object.entries(cropMap).map(([cropName, count]) => ({ crop: cropName, count })).sort((a, b) => b.count - a.count),
        predictedDiseases: Object.entries(diseaseMap).map(([disease, count]) => ({ disease, count })).sort((a, b) => b.count - a.count).slice(0, 10),
      },
      productAnalytics: {
        trackedEvents: events.length,
        voiceFailures,
        mapBoundarySaves,
        farmSyncOk,
        farmSyncFailures,
        yieldRecalculations,
        featureUsage: Object.entries(featureMap).map(([feature, count]) => ({ feature, count })).sort((a, b) => b.count - a.count),
      },
      integrationAvailability: {
        weather: config.openWeatherApiKey ? 'configured' : 'unconfigured',
        market: config.agmarknetApiKey ? 'configured' : 'unconfigured',
        ai: config.aiMockMode ? 'mock_mode' : hasConfiguredAi ? 'configured' : 'unconfigured',
        storage: config.storage.driver,
        sms: config.sms.provider,
      },
      systemAnalytics: getRuntimeMetricsSnapshot(),
    });
  } catch (err) {
    next(err);
  }
});

// ============================================
// 11. REPORTS & EXPORT CENTER (/admin/reports)
// ============================================
router.get('/reports/definitions', requirePermission('reports:view'), (req, res) => {
  const defs = Object.entries(REPORT_DEFINITIONS)
    .filter(([, def]) => hasPermission(req.user.role, def.requiredPermission))
    .map(([key, def]) => ({
      key,
      title: def.title,
      description: def.description,
      columns: getAllowedColumns(key, req.user.role),
    }));
  res.json({ reports: defs, formats: ['csv', 'xlsx', 'pdf'] });
});

router.post('/reports/preview', requirePermission('reports:view'), async (req, res, next) => {
  try {
    const schema = z.object({
      reportType: z.string().trim().min(1),
      filters: z.record(z.string(), z.unknown()).optional(),
      columns: z.array(z.string()).optional(),
    });
    const parsed = schema.parse(req.body || {});
    const def = REPORT_DEFINITIONS[parsed.reportType];
    if (!def) return res.status(400).json({ error: 'Unknown report type' });
    if (!hasPermission(req.user.role, def.requiredPermission)) {
      return res.status(403).json({ error: 'Insufficient permissions for this report' });
    }

    const columns = getAllowedColumns(parsed.reportType, req.user.role, parsed.columns);
    const rows = await queryReportRows(parsed.reportType, parsed.filters || {}, req.user.role);

    res.json({
      reportType: parsed.reportType,
      title: def.title,
      columns,
      totalCount: rows.length,
      previewRows: rows.slice(0, 15),
    });
  } catch (err) {
    if (err instanceof z.ZodError) return res.status(400).json({ error: 'Invalid preview request' });
    next(err);
  }
});

router.post('/reports/export', requirePermission('reports:export'), async (req, res, next) => {
  try {
    const schema = z.object({
      reportType: z.string().trim().min(1),
      format: z.enum(['csv', 'xlsx', 'pdf']),
      filters: z.record(z.string(), z.unknown()).optional(),
      columns: z.array(z.string()).optional(),
      name: z.string().trim().max(150).optional(),
    });
    const parsed = schema.parse(req.body || {});

    const generated = await generateReportBuffer({
      reportType: parsed.reportType,
      format: parsed.format,
      filters: parsed.filters || {},
      columns: parsed.columns,
      userRole: req.user.role,
    });

    const saved = savePrivateExportFile(generated.filename, generated.buffer);

    let exportRecord = null;
    try {
      exportRecord = await prisma.reportExport.create({
        data: {
          name: parsed.name || generated.title,
          reportType: parsed.reportType,
          format: parsed.format,
          requestedById: req.user.userId,
          status: 'ready',
          filters: JSON.stringify(parsed.filters || {}),
          columns: JSON.stringify(generated.columns),
          recordCount: generated.recordCount,
          fileKey: saved.fileKey,
          fileSizeBytes: saved.sizeBytes,
          expiresAt: generated.expiresAt,
        },
      });
    } catch {
      // Allow direct download even if history write fails
    }

    await logAudit({
      actorId: req.user.userId,
      actorRole: req.user.role,
      action: 'REPORT_EXPORTED',
      resourceType: 'report_export',
      resourceId: exportRecord?.id || parsed.reportType,
      metadata: {
        reportType: parsed.reportType,
        format: parsed.format,
        recordCount: generated.recordCount,
        filters: parsed.filters || {},
      },
      correlationId: req.correlationId,
      ipAddress: req.ip,
    });

    res.setHeader('Content-Type', generated.contentType);
    res.setHeader('Content-Disposition', `attachment; filename="${generated.filename}"`);
    res.setHeader('X-Export-Record-Count', String(generated.recordCount));
    if (exportRecord) res.setHeader('X-Export-Id', exportRecord.id);
    res.send(generated.buffer);
  } catch (err) {
    if (err instanceof z.ZodError) return res.status(400).json({ error: err.issues[0]?.message || 'Invalid export request' });
    next(err);
  }
});

router.get('/reports/history', requirePermission('reports:view'), async (req, res, next) => {
  try {
    const exports = await prisma.reportExport.findMany({
      orderBy: { createdAt: 'desc' },
      take: 50,
      include: { requestedBy: { select: { name: true, role: true } } },
    });
    const now = Date.now();
    res.json({
      exports: exports.map((e) => {
        const expired = e.expiresAt ? new Date(e.expiresAt).getTime() < now : false;
        return {
          id: e.id,
          name: e.name,
          reportType: e.reportType,
          format: e.format,
          status: expired ? 'expired' : e.status,
          recordCount: e.recordCount,
          fileSizeBytes: e.fileSizeBytes,
          downloadCount: e.downloadCount,
          requestedBy: e.requestedBy?.name || e.requestedBy?.role || 'Admin',
          expiresAt: e.expiresAt,
          createdAt: e.createdAt,
          canDownload: !expired && e.status === 'ready' && Boolean(e.fileKey),
        };
      }),
    });
  } catch (err) {
    next(err);
  }
});

router.get('/reports/:id/download', requirePermission('reports:export'), async (req, res, next) => {
  try {
    const exp = await prisma.reportExport.findUnique({ where: { id: req.params.id } });
    if (!exp) return res.status(404).json({ error: 'Export not found' });
    if (exp.expiresAt && new Date(exp.expiresAt).getTime() < Date.now()) {
      deleteLocalFileIfPresent(exp.fileKey);
      return res.status(410).json({ error: 'This export link has expired. Please generate a new report.' });
    }
    const def = REPORT_DEFINITIONS[exp.reportType];
    if (def && !hasPermission(req.user.role, def.requiredPermission)) {
      return res.status(403).json({ error: 'Insufficient permissions to download this report.' });
    }
    const buffer = readPrivateExportFile(exp.fileKey);
    if (!buffer) return res.status(404).json({ error: 'Export file is no longer available on disk.' });

    await prisma.reportExport.update({
      where: { id: exp.id },
      data: { downloadCount: { increment: 1 } },
    });

    const ct =
      exp.format === 'xlsx'
        ? 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
        : exp.format === 'pdf'
          ? 'application/pdf'
          : 'text/csv; charset=utf-8';
    res.setHeader('Content-Type', ct);
    res.setHeader('Content-Disposition', `attachment; filename="${exp.reportType}.${exp.format}"`);
    res.send(buffer);
  } catch (err) {
    next(err);
  }
});

// ============================================
// 12. AUDIT LOGS (/admin/audit-logs)
// ============================================
router.get('/audit-logs', requirePermission('audit:view'), async (req, res, next) => {
  try {
    const { page, limit, skip } = parsePagination(req.query);
    const action = req.query.action ? String(req.query.action).trim() : '';
    const resourceType = req.query.resourceType ? String(req.query.resourceType).trim() : '';
    const search = req.query.search ? String(req.query.search).trim() : '';

    const where = {
      ...(action && { action: { contains: action, mode: 'insensitive' } }),
      ...(resourceType && { resourceType: { equals: resourceType } }),
      ...(search && {
        OR: [
          { action: { contains: search, mode: 'insensitive' } },
          { reason: { contains: search, mode: 'insensitive' } },
          { resourceId: { contains: search, mode: 'insensitive' } },
          { correlationId: { contains: search, mode: 'insensitive' } },
        ],
      }),
    };

    const [logs, total] = await Promise.all([
      prisma.auditLog.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
        include: { actor: { select: { name: true, role: true } } },
      }),
      prisma.auditLog.count({ where }),
    ]);

    res.json({
      logs: logs.map((l) => ({
        ...l,
        actorName: l.actor?.name || l.actorRole || 'System',
      })),
      pagination: { page, limit, total, pages: Math.max(1, Math.ceil(total / limit)) },
    });
  } catch (err) {
    next(err);
  }
});

// ============================================
// 13. SYSTEM HEALTH (/admin/system)
// ============================================
router.get('/system', requirePermission('system:view'), async (req, res, next) => {
  try {
    const config = getConfig();
    let dbStatus = 'unavailable';
    let dbLatencyMs = null;
    let lastMandiSync = null;
    try {
      const start = Date.now();
      await prisma.$queryRaw`SELECT 1`;
      dbLatencyMs = Date.now() - start;
      dbStatus = 'healthy';
      const s = await prisma.systemSetting.findUnique({ where: { id: 'last_mandi_fetch' } });
      lastMandiSync = s?.value || null;
    } catch {
      dbStatus = 'unavailable';
    }

    res.json({
      checkedAt: new Date().toISOString(),
      services: {
        backend: { status: 'healthy', version: '3.0.0', nodeVersion: process.version },
        database: { status: dbStatus, latencyMs: dbLatencyMs },
        ai: { status: config.aiMockMode ? 'degraded' : 'healthy', ...getAiStatus() },
        weather: { status: config.openWeatherApiKey ? 'healthy' : 'unavailable', configured: Boolean(config.openWeatherApiKey) },
        market: {
          status: config.agmarknetApiKey ? (lastMandiSync ? 'healthy' : 'degraded') : 'unavailable',
          configured: Boolean(config.agmarknetApiKey),
          lastSync: lastMandiSync,
        },
        storage: { status: 'healthy', driver: config.storage.driver },
      },
      metrics: getRuntimeMetricsSnapshot(),
    });
  } catch (err) {
    next(err);
  }
});

// ============================================
// 14. ADMIN SETTINGS & PERMISSION MATRIX (/admin/settings)
// ============================================
router.get('/settings', requirePermission('admin:access'), (req, res) => {
  const config = getConfig();
  res.json({
    environment: config.nodeEnv,
    exportRetentionHours: config.exportRetentionHours,
    storageDriver: config.storage.driver,
    smsProvider: config.sms.provider,
    cronEnabledInApi: config.enableCron,
    roles: Array.from(ADMIN_ROLES),
    permissionMatrix: PERMISSION_MATRIX,
  });
});

module.exports = router;
