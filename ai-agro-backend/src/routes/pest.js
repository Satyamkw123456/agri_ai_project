const express = require('express');
const { authMiddleware } = require('../middleware/auth');
const { getPestRiskPrediction } = require('../services/aiService');

const router = express.Router();

// ============================================
// POST /api/pest/predict
// ============================================
router.post('/predict', authMiddleware, async (req, res, next) => {
  try {
    const { temperature, humidity, rainfall, crop, growthStage } = req.body;
    
    if (!temperature || !humidity || !crop) {
      return res.status(400).json({ error: 'Missing required weather or crop data' });
    }

    const weatherData = { temperature, humidity, rainfall: rainfall || 0 };
    const userLang = req.user.language || 'en';

    const prediction = await getPestRiskPrediction(weatherData, crop, growthStage || 'Vegetative', userLang);

    res.json({ success: true, prediction });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
