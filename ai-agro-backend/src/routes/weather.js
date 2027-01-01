const express = require('express');
const { getWeatherBundle } = require('../services/weatherService');

const router = express.Router();

// GET /api/weather/bundle — Complete weather + forecast + spray + insights in one call
router.get('/bundle', async (req, res, next) => {
  try {
    const bundle = await getWeatherBundle(req.query.lat, req.query.lon);
    res.json(bundle);
  } catch (err) {
    next(err);
  }
});

// GET /api/weather/current
router.get('/current', async (req, res, next) => {
  try {
    const bundle = await getWeatherBundle(req.query.lat, req.query.lon);
    res.json({
      ...bundle.current,
      source: bundle.source,
      provider: bundle.provider,
      lastUpdated: bundle.lastUpdated,
      alerts: bundle.alerts,
      insights: bundle.insights,
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/weather/forecast — 5-day forecast
router.get('/forecast', async (req, res, next) => {
  try {
    const bundle = await getWeatherBundle(req.query.lat, req.query.lon);
    res.json({
      forecast: bundle.forecast,
      location: bundle.current.location,
      source: bundle.source,
      provider: bundle.provider,
      lastUpdated: bundle.lastUpdated,
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/weather/spray-window
router.get('/spray-window', async (req, res, next) => {
  try {
    const bundle = await getWeatherBundle(req.query.lat, req.query.lon);
    res.json({
      ...bundle.spray,
      source: bundle.source,
      provider: bundle.provider,
      lastUpdated: bundle.lastUpdated,
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
