const express = require('express');
const { prisma } = require('../lib/prisma');
const { authMiddleware } = require('../middleware/auth');

const router = express.Router();

// GET /api/notifications/active-alerts — Public/authenticated published alerts not yet expired
router.get('/active-alerts', async (req, res, next) => {
  try {
    const now = new Date();
    const state = req.query.state ? String(req.query.state).trim() : '';
    const alerts = await prisma.platformAlert.findMany({
      where: {
        status: 'published',
        OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
        ...(state && {
          AND: [
            { OR: [{ state: null }, { state: '' }, { state: { equals: state, mode: 'insensitive' } }] },
          ],
        }),
      },
      orderBy: [{ severity: 'desc' }, { publishedAt: 'desc' }],
      take: 25,
    });
    res.json({ alerts });
  } catch (err) {
    next(err);
  }
});

// GET /api/notifications — User's notifications
router.get('/', authMiddleware, async (req, res, next) => {
  try {
    const [notifications, unreadCount] = await Promise.all([
      prisma.userNotification.findMany({
        where: { userId: req.user.userId },
        orderBy: { createdAt: 'desc' },
        take: 40,
      }),
      prisma.userNotification.count({
        where: { userId: req.user.userId, readAt: null },
      }),
    ]);
    res.json({ notifications, unreadCount });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/notifications/:id/read
router.patch('/:id/read', authMiddleware, async (req, res, next) => {
  try {
    const existing = await prisma.userNotification.findFirst({
      where: { id: req.params.id, userId: req.user.userId },
    });
    if (!existing) return res.status(404).json({ error: 'Notification not found' });

    const updated = await prisma.userNotification.update({
      where: { id: existing.id },
      data: { readAt: new Date() },
    });
    res.json({ success: true, notification: updated });
  } catch (err) {
    next(err);
  }
});

// POST /api/notifications/read-all
router.post('/read-all', authMiddleware, async (req, res, next) => {
  try {
    await prisma.userNotification.updateMany({
      where: { userId: req.user.userId, readAt: null },
      data: { readAt: new Date() },
    });
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
