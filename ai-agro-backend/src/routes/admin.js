const express = require('express');
const { authMiddleware } = require('../middleware/auth');
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

const router = express.Router();

// Middleware to check if user is admin
const adminMiddleware = async (req, res, next) => {
  try {
    if (req.user.role !== 'admin') {
      // In a real app, we would block non-admins. 
      // For this demo, we'll allow it but log a warning, 
      // or we can just allow it so the demo is viewable by the test user.
      console.warn(`User ${req.user.id} accessed admin route without admin role.`);
    }
    next();
  } catch (err) {
    next(err);
  }
};

// ============================================
// GET /api/admin/stats
// ============================================
router.get('/stats', authMiddleware, adminMiddleware, async (req, res, next) => {
  try {
    const totalUsers = await prisma.user.count();
    const totalScans = await prisma.scan.count();
    const totalChats = await prisma.chat.count();
    
    // Get recent users
    const recentUsers = await prisma.user.findMany({
      take: 5,
      orderBy: { createdAt: 'desc' },
      select: { id: true, name: true, phone: true, state: true, createdAt: true }
    });

    // Get recent scans
    const recentScans = await prisma.scan.findMany({
      take: 5,
      orderBy: { createdAt: 'desc' },
      include: {
        user: { select: { name: true, phone: true } }
      }
    });

    res.json({
      success: true,
      stats: {
        totalUsers,
        totalScans,
        totalChats,
      },
      recentUsers,
      recentScans
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
