const express = require('express');
const { authMiddleware } = require('../middleware/auth');
const { getYieldEstimate } = require('../services/aiService');

const router = express.Router();

// ============================================
// POST /api/yield/estimate
// ============================================
router.post('/estimate', authMiddleware, async (req, res, next) => {
  try {
    const { crop, farmSize, expectedPrice, investmentCost, region } = req.body;
    
    if (!crop || !farmSize) {
      return res.status(400).json({ error: 'Missing required crop or farmSize' });
    }

    const userLang = req.user.language || 'en';

    const estimate = await getYieldEstimate(req.body, userLang);

    res.json({ success: true, estimate });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
