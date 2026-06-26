const express = require('express');
const { authMiddleware } = require('../middleware/auth');
const { getGovernmentSchemes } = require('../services/aiService');

const router = express.Router();

// ============================================
// POST /api/scheme/find
// ============================================
router.post('/find', authMiddleware, async (req, res, next) => {
  try {
    const { state, farmSize, crop, category, gender } = req.body;
    
    if (!state || !farmSize) {
      return res.status(400).json({ error: 'Missing required state or farmSize' });
    }

    const userLang = req.user.language || 'en';

    const result = await getGovernmentSchemes(req.body, userLang);

    res.json({ success: true, schemes: result.schemes });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
