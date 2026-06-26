const express = require('express');
const { PrismaClient } = require('@prisma/client');
const {
  generateAccessToken,
  generateRefreshTokenString,
  authMiddleware,
  REFRESH_EXPIRES_IN_DAYS,
} = require('../middleware/auth');

const router = express.Router();
const prisma = new PrismaClient();

// ============================================
// POST /api/auth/send-otp
// ============================================
router.post('/send-otp', async (req, res, next) => {
  try {
    const { phone } = req.body;
    if (!phone || phone.length < 10) {
      return res.status(400).json({ error: 'Valid phone number required' });
    }

    // Generate 6-digit OTP (hardcoded to 123456 for easy dev testing)
    const code = process.env.NODE_ENV === 'production' 
      ? String(Math.floor(100000 + Math.random() * 900000)) 
      : '123456';
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000); // 5 minutes

    // Find or create user
    let user = await prisma.user.findUnique({ where: { phone } });
    if (!user) {
      user = await prisma.user.create({ data: { phone } });
    }

    // Save OTP
    await prisma.otp.create({
      data: {
        phone,
        code,
        expiresAt,
        userId: user.id,
      },
    });

    // In production, send via MSG91/Twilio here
    // For development, log to console
    console.log(`\n📱 OTP for ${phone}: ${code}\n`);

    res.json({
      success: true,
      message: 'OTP sent successfully',
      // ONLY in dev mode — remove in production
      ...(process.env.NODE_ENV !== 'production' && { devOtp: code }),
    });
  } catch (err) {
    next(err);
  }
});

// ============================================
// POST /api/auth/verify-otp
// ============================================
router.post('/verify-otp', async (req, res, next) => {
  try {
    const { phone, otp } = req.body;
    if (!phone || !otp) {
      return res.status(400).json({ error: 'Phone and OTP required' });
    }

    // Find the latest unused OTP for this phone
    const otpRecord = await prisma.otp.findFirst({
      where: {
        phone,
        code: otp,
        verified: false,
        expiresAt: { gt: new Date() },
      },
      orderBy: { createdAt: 'desc' },
    });

    if (!otpRecord) {
      return res.status(400).json({ error: 'Invalid or expired OTP' });
    }

    // Mark OTP as verified
    await prisma.otp.update({
      where: { id: otpRecord.id },
      data: { verified: true },
    });

    // Get user
    const user = await prisma.user.findUnique({ where: { phone } });
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Generate tokens
    const accessToken = generateAccessToken(user);
    const refreshTokenStr = generateRefreshTokenString();
    const refreshExpiresAt = new Date(
      Date.now() + REFRESH_EXPIRES_IN_DAYS * 24 * 60 * 60 * 1000
    );

    // Store refresh token
    await prisma.refreshToken.create({
      data: {
        token: refreshTokenStr,
        userId: user.id,
        expiresAt: refreshExpiresAt,
      },
    });

    // Determine if profile is complete
    const isProfileComplete = !!(user.name && user.state);

    res.json({
      success: true,
      accessToken,
      refreshToken: refreshTokenStr,
      user: {
        id: user.id,
        phone: user.phone,
        name: user.name,
        village: user.village,
        taluka: user.taluka,
        district: user.district,
        state: user.state,
        language: user.language,
        role: user.role,
        farmSize: user.farmSize,
        mainCrops: user.mainCrops,
      },
      isProfileComplete,
    });
  } catch (err) {
    next(err);
  }
});

// ============================================
// POST /api/auth/refresh
// ============================================
router.post('/refresh', async (req, res, next) => {
  try {
    const { refreshToken } = req.body;
    if (!refreshToken) {
      return res.status(400).json({ error: 'Refresh token required' });
    }

    const tokenRecord = await prisma.refreshToken.findUnique({
      where: { token: refreshToken },
      include: { user: true },
    });

    if (!tokenRecord || tokenRecord.expiresAt < new Date()) {
      // Clean up expired token if it exists
      if (tokenRecord) {
        await prisma.refreshToken.delete({ where: { id: tokenRecord.id } });
      }
      return res.status(401).json({ error: 'Invalid or expired refresh token' });
    }

    // Generate new access token
    const accessToken = generateAccessToken(tokenRecord.user);

    res.json({ success: true, accessToken });
  } catch (err) {
    next(err);
  }
});

// ============================================
// POST /api/auth/logout
// ============================================
router.post('/logout', authMiddleware, async (req, res, next) => {
  try {
    const { refreshToken } = req.body;
    if (refreshToken) {
      await prisma.refreshToken.deleteMany({
        where: { token: refreshToken, userId: req.user.userId },
      });
    }
    res.json({ success: true, message: 'Logged out successfully' });
  } catch (err) {
    next(err);
  }
});

// ============================================
// GET /api/auth/me
// ============================================
router.get('/me', authMiddleware, async (req, res, next) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.userId },
      select: {
        id: true,
        phone: true,
        name: true,
        village: true,
        taluka: true,
        district: true,
        state: true,
        language: true,
        role: true,
        farmSize: true,
        mainCrops: true,
        createdAt: true,
        _count: { select: { scans: true, chats: true, farms: true } },
      },
    });

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json(user);
  } catch (err) {
    next(err);
  }
});

// ============================================
// PUT /api/auth/profile
// ============================================
router.put('/profile', authMiddleware, async (req, res, next) => {
  try {
    const { name, village, taluka, district, state, language, farmSize, mainCrops } = req.body;

    const user = await prisma.user.update({
      where: { id: req.user.userId },
      data: {
        ...(name !== undefined && { name }),
        ...(village !== undefined && { village }),
        ...(taluka !== undefined && { taluka }),
        ...(district !== undefined && { district }),
        ...(state !== undefined && { state }),
        ...(language !== undefined && { language }),
        ...(farmSize !== undefined && { farmSize: parseFloat(farmSize) || null }),
        ...(mainCrops !== undefined && { mainCrops }),
      },
    });

    res.json({
      success: true,
      user: {
        id: user.id,
        phone: user.phone,
        name: user.name,
        village: user.village,
        taluka: user.taluka,
        district: user.district,
        state: user.state,
        language: user.language,
        role: user.role,
        farmSize: user.farmSize,
        mainCrops: user.mainCrops,
      },
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
