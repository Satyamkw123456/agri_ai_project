const express = require('express');
const { authMiddleware } = require('../middleware/auth');
const { getFertilizerRecommendation } = require('../services/aiService');

const router = express.Router();

// ============================================
// POST /api/fertilizer/recommend
// ============================================
router.post('/recommend', authMiddleware, async (req, res, next) => {
  try {
    const { nitrogen, phosphorus, potassium, ph, soilType, crop, growthStage } = req.body;
    
    if (!nitrogen || !phosphorus || !potassium || !ph || !crop) {
      return res.status(400).json({ error: 'Missing required soil or crop data' });
    }

    const soilData = { nitrogen, phosphorus, potassium, ph, soilType: soilType || 'Unknown' };
    const userLang = req.user.language || 'en';

    const recommendation = await getFertilizerRecommendation(soilData, crop, growthStage || 'Pre-sowing', userLang);

    res.json({ success: true, recommendation });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
