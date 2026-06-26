const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { PrismaClient } = require('@prisma/client');
const { authMiddleware } = require('../middleware/auth');
const { detectDisease } = require('../services/aiService');

const router = express.Router();
const prisma = new PrismaClient();

// Configure multer for image uploads
const uploadsDir = path.join(__dirname, '../../uploads/scans');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadsDir),
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
  fileFilter: (req, file, cb) => {
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Only JPEG, PNG, and WebP images are allowed'));
    }
  },
});

// ============================================
// POST /api/scan/detect — Upload + AI analysis
// ============================================
router.post('/detect', authMiddleware, upload.single('image'), async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'Image file required' });
    }

    const cropType = req.body.cropType || 'Unknown';
    const stage1Hint = req.body.stage1Hint || null;
    const imageUrl = `/uploads/scans/${req.file.filename}`;
    const imageBuffer = fs.readFileSync(req.file.path);

    // Call AI service
    let aiResult;
    try {
      aiResult = await detectDisease(imageBuffer, req.file.mimetype, cropType, stage1Hint);
    } catch (aiError) {
      // Save scan even if AI fails
      const scan = await prisma.scan.create({
        data: {
          userId: req.user.userId,
          imageUrl,
          cropType,
          diseaseName: 'AI Analysis Failed',
          confidence: 0,
          severity: 'Unknown',
          treatment: JSON.stringify({ error: aiError.message }),
        },
      });
      return res.status(503).json({
        error: 'AI analysis failed',
        message: aiError.message,
        scanId: scan.id,
        imageUrl,
      });
    }

    // Save scan with AI result
    const scan = await prisma.scan.create({
      data: {
        userId: req.user.userId,
        imageUrl,
        cropType: aiResult.cropType || cropType,
        diseaseName: aiResult.disease,
        confidence: aiResult.confidence,
        severity: aiResult.severity,
        treatment: JSON.stringify(aiResult.treatment),
        rawResponse: JSON.stringify(aiResult),
      },
    });

    res.json({
      success: true,
      scan: {
        id: scan.id,
        imageUrl,
        ...aiResult,
      },
    });
  } catch (err) {
    next(err);
  }
});

// ============================================
// GET /api/scan/history — User's scan history
// ============================================
router.get('/history', authMiddleware, async (req, res, next) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;

    const [scans, total] = await Promise.all([
      prisma.scan.findMany({
        where: { userId: req.user.userId },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      prisma.scan.count({ where: { userId: req.user.userId } }),
    ]);

    // Parse JSON fields
    const enrichedScans = scans.map(s => ({
      ...s,
      treatment: s.treatment ? JSON.parse(s.treatment) : null,
    }));

    res.json({
      scans: enrichedScans,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    });
  } catch (err) {
    next(err);
  }
});

// ============================================
// GET /api/scan/:id — Single scan detail
// ============================================
router.get('/:id', authMiddleware, async (req, res, next) => {
  try {
    const scan = await prisma.scan.findFirst({
      where: { id: req.params.id, userId: req.user.userId },
    });

    if (!scan) {
      return res.status(404).json({ error: 'Scan not found' });
    }

    res.json({
      ...scan,
      treatment: scan.treatment ? JSON.parse(scan.treatment) : null,
      rawResponse: scan.rawResponse ? JSON.parse(scan.rawResponse) : null,
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
