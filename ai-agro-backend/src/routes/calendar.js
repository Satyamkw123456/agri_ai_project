const express = require('express');
const { authMiddleware } = require('../middleware/auth');
const { getCropCalendar } = require('../services/aiService');

const router = express.Router();

// ============================================
// POST /api/calendar/generate
// ============================================
router.post('/generate', authMiddleware, async (req, res, next) => {
  try {
    const { crop, sowingDate, region } = req.body;
    
    if (!crop || !sowingDate || !region) {
      return res.status(400).json({ error: 'Missing required crop, sowingDate, or region' });
    }

    const userLang = req.user.language || 'en';

    const calendar = await getCropCalendar(crop, sowingDate, region, userLang);

    res.json({ success: true, calendar });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
