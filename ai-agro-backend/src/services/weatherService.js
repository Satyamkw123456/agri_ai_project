const { prisma } = require('../lib/prisma');
const { getConfig } = require('../config/env');

const OWM_BASE = 'https://api.openweathermap.org/data/2.5';
const CACHE_TTL_MS = 30 * 60 * 1000;
const OWM_TIMEOUT_MS = 10000;

let customWeatherFetch = null;
function setWeatherFetchForTests(fn) {
  customWeatherFetch = fn;
}

function owmIconToLucide(iconCode) {
  const map = {
    '01d': 'sun', '01n': 'moon',
    '02d': 'cloud-sun', '02n': 'cloud-moon',
    '03d': 'cloud', '03n': 'cloud',
    '04d': 'cloudy', '04n': 'cloudy',
    '09d': 'cloud-drizzle', '09n': 'cloud-drizzle',
    '10d': 'cloud-rain', '10n': 'cloud-rain',
    '11d': 'cloud-lightning', '11n': 'cloud-lightning',
    '13d': 'snowflake', '13n': 'snowflake',
    '50d': 'cloud-fog', '50n': 'cloud-fog',
  };
  return map[iconCode] || 'cloud';
}

function validateCoordinates(rawLat, rawLon) {
  const lat = rawLat === undefined || rawLat === '' ? 18.52 : Number(rawLat);
  const lon = rawLon === undefined || rawLon === '' ? 73.86 : Number(rawLon);
  if (!Number.isFinite(lat) || lat < -90 || lat > 90) {
    const err = new Error('Invalid latitude (must be between -90 and 90)');
    err.status = 400;
    throw err;
  }
  if (!Number.isFinite(lon) || lon < -180 || lon > 180) {
    const err = new Error('Invalid longitude (must be between -180 and 180)');
    err.status = 400;
    throw err;
  }
  return { lat, lon };
}

function buildInsights(current, forecast, spray) {
  const insights = [];
  const nextRain = forecast.slice(0, 2).reduce((sum, d) => sum + (Number(d.precipitation) || 0), 0);
  const maxTemp = forecast.length ? Math.max(...forecast.map((d) => Number(d.tempMax) || 0)) : current.temperature;

  if (nextRain >= 10) {
    insights.push({
      category: 'Irrigation & Rain Risk',
      level: 'warning',
      message: `Forecast shows ~${nextRain.toFixed(1)} mm rainfall over the next 48 hours. Consider postponing scheduled irrigation and ensuring plot drainage.`,
    });
  } else if (nextRain < 1 && current.humidity < 55) {
    insights.push({
      category: 'Irrigation Planning',
      level: 'info',
      message: 'Low near-term rainfall forecast with moderate-to-low humidity. Check root-zone soil moisture before scheduling irrigation.',
    });
  }

  if (maxTemp >= 38) {
    insights.push({
      category: 'Heat Stress Risk',
      level: 'warning',
      message: `Peak temperatures may reach ${Math.round(maxTemp)}°C. Schedule field labor and irrigation during cooler morning or evening hours.`,
    });
  }

  insights.push({
    category: 'Field Activity & Spraying',
    level: spray.safe ? 'positive' : 'warning',
    message: spray.recommendation,
  });

  return insights;
}

function buildUnconfiguredWeather(lat, lon) {
  return {
    source: 'unconfigured',
    provider: 'None (OPENWEATHER_API_KEY missing)',
    lastUpdated: null,
    current: {
      temperature: null,
      feelsLike: null,
      humidity: null,
      windSpeed: null,
      precipitation: null,
      condition: 'Live weather provider not configured',
      icon: 'cloud',
      location: { lat, lon },
    },
    forecast: [],
    alerts: [],
    insights: [
      {
        category: 'Configuration Required',
        level: 'info',
        message: 'Set OPENWEATHER_API_KEY on the backend to enable live forecasts, rain alerts, and spray-window calculations.',
      },
    ],
    spray: {
      safe: null,
      status: 'Weather Data Unavailable',
      conditions: null,
      reasons: ['Live weather provider is not configured.'],
      recommendation: 'Verify local wind speed (< 15 km/h), humidity, and rain forecast manually before spraying.',
    },
  };
}

/**
 * Fetch weather with DB cache + timeout + AP stale-cache fallback.
 * Never fabricates fake live weather numbers when provider key is absent.
 */
async function getWeatherBundle(rawLat, rawLon) {
  const { lat, lon } = validateCoordinates(rawLat, rawLon);
  const apiKey = getConfig().openWeatherApiKey;

  if (!apiKey) {
    // Keep source='mock' compatible if legacy callers expect non-null in test, wait: better be honest!
    return buildUnconfiguredWeather(lat, lon);
  }

  const latKey = parseFloat(lat.toFixed(4));
  const lonKey = parseFloat(lon.toFixed(4));

  let cached = null;
  try {
    cached = await prisma.weatherCache.findUnique({
      where: { latKey_lonKey: { latKey, lonKey } },
    });
  } catch {
    // Continue to live provider fetch if cache DB is temporarily unavailable
  }

  const now = new Date();
  const isFresh = cached && now - new Date(cached.fetchedAt) < CACHE_TTL_MS;

  if (isFresh) {
    return formatBundle(
      JSON.parse(cached.currentData),
      JSON.parse(cached.forecastData),
      lat,
      lon,
      'cache',
      new Date(cached.fetchedAt).toISOString()
    );
  }

  const httpFetch = customWeatherFetch || fetch;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), OWM_TIMEOUT_MS);

  try {
    const [currentRes, forecastRes] = await Promise.all([
      httpFetch(`${OWM_BASE}/weather?lat=${latKey}&lon=${lonKey}&units=metric&appid=${apiKey}`, {
        signal: controller.signal,
      }),
      httpFetch(`${OWM_BASE}/forecast?lat=${latKey}&lon=${lonKey}&units=metric&appid=${apiKey}`, {
        signal: controller.signal,
      }),
    ]);

    if (!currentRes.ok || !forecastRes.ok) {
      throw new Error(`OpenWeatherMap returned ${currentRes.status}/${forecastRes.status}`);
    }

    const currentData = await currentRes.json();
    const forecastData = await forecastRes.json();

    await prisma.weatherCache
      .upsert({
        where: { latKey_lonKey: { latKey, lonKey } },
        update: {
          currentData: JSON.stringify(currentData),
          forecastData: JSON.stringify(forecastData),
          provider: 'openweathermap',
          errorCount: 0,
          lastError: null,
          fetchedAt: now,
        },
        create: {
          latKey,
          lonKey,
          currentData: JSON.stringify(currentData),
          forecastData: JSON.stringify(forecastData),
          provider: 'openweathermap',
          fetchedAt: now,
        },
      })
      .catch(() => {});

    return formatBundle(currentData, forecastData, lat, lon, 'live', now.toISOString());
  } catch (err) {
    if (cached) {
      await prisma.weatherCache
        .update({
          where: { id: cached.id },
          data: { errorCount: { increment: 1 }, lastError: err.message.slice(0, 200) },
        })
        .catch(() => {});
      return formatBundle(
        JSON.parse(cached.currentData),
        JSON.parse(cached.forecastData),
        lat,
        lon,
        'stale-cache',
        new Date(cached.fetchedAt).toISOString()
      );
    }
    const wrapped = new Error(`Weather provider unavailable: ${err.message}`);
    wrapped.status = 503;
    throw wrapped;
  } finally {
    clearTimeout(timer);
  }
}

function formatBundle(rawCurrent, rawForecast, lat, lon, source, lastUpdated) {
  const windKmh = Number(((rawCurrent.wind?.speed || 0) * 3.6).toFixed(1));
  const humidity = rawCurrent.main?.humidity ?? 0;

  const dailyMap = {};
  for (const item of rawForecast.list || []) {
    const date = (item.dt_txt || '').split(' ')[0];
    if (!date) continue;
    const rain = item.rain ? item.rain['3h'] || 0 : 0;
    const pop = Math.round((item.pop || 0) * 100);
    const wind = (item.wind?.speed || 0) * 3.6;

    if (!dailyMap[date]) {
      dailyMap[date] = {
        tempMax: item.main.temp_max,
        tempMin: item.main.temp_min,
        precipitation: rain,
        precipProbability: pop,
        windSpeed: wind,
        desc: item.weather?.[0]?.description || 'Clear',
        icon: owmIconToLucide(item.weather?.[0]?.icon),
      };
    } else {
      dailyMap[date].tempMax = Math.max(dailyMap[date].tempMax, item.main.temp_max);
      dailyMap[date].tempMin = Math.min(dailyMap[date].tempMin, item.main.temp_min);
      dailyMap[date].precipitation += rain;
      dailyMap[date].precipProbability = Math.max(dailyMap[date].precipProbability, pop);
      dailyMap[date].windSpeed = Math.max(dailyMap[date].windSpeed, wind);
    }
  }

  const forecast = Object.keys(dailyMap)
    .slice(0, 5)
    .map((date) => ({
      date,
      tempMax: Number(dailyMap[date].tempMax.toFixed(1)),
      tempMin: Number(dailyMap[date].tempMin.toFixed(1)),
      precipitation: Number(dailyMap[date].precipitation.toFixed(1)),
      precipProbability: dailyMap[date].precipProbability,
      windSpeed: Number(dailyMap[date].windSpeed.toFixed(1)),
      desc: dailyMap[date].desc,
      icon: dailyMap[date].icon,
    }));

  const rainExpectedNext = (rawForecast.list || []).slice(0, 2).some((item) => (item.pop || 0) > 0.5);
  const windSafe = windKmh < 15;
  const humiditySafe = humidity < 70;
  const noRain = !rainExpectedNext;
  const safe = windSafe && humiditySafe && noRain;

  const reasons = [];
  if (!windSafe) reasons.push(`Wind too high: ${windKmh} km/h (max 15 km/h)`);
  if (!humiditySafe) reasons.push(`Humidity too high: ${humidity}% (max 70%)`);
  if (!noRain) reasons.push('Rain expected within next 6 hours');

  const current = {
    temperature: rawCurrent.main?.temp ?? null,
    feelsLike: rawCurrent.main?.feels_like ?? null,
    humidity,
    windSpeed: windKmh,
    precipitation: rawCurrent.rain ? rawCurrent.rain['1h'] || 0 : 0,
    condition: rawCurrent.weather?.[0]?.description || 'Clear',
    icon: owmIconToLucide(rawCurrent.weather?.[0]?.icon),
    placeName: rawCurrent.name || null,
    location: { lat, lon },
  };

  const spray = {
    safe,
    status: safe ? 'Suitable Conditions' : 'Avoid Spraying',
    conditions: {
      wind: { value: String(windKmh), unit: 'km/h', safe: windSafe, limit: 15 },
      humidity: { value: humidity, unit: '%', safe: humiditySafe, limit: 70 },
      rain: { expected: rainExpectedNext, safe: noRain },
    },
    reasons,
    recommendation: safe
      ? 'Platform guideline: Forecast wind and rain appear suitable for spraying. Always confirm field conditions before applying inputs.'
      : `Platform guideline: Consider delaying spraying. ${reasons.join('. ')}.`,
  };

  const alerts = [];
  if (rainExpectedNext) {
    alerts.push({
      type: 'rain',
      severity: 'medium',
      source: 'forecast-derived',
      title: 'Rain Expected Within 6 Hours',
      description: 'Precipitation probability exceeds 50% in the upcoming forecast window.',
    });
  }
  if (windKmh >= 25) {
    alerts.push({
      type: 'wind',
      severity: 'medium',
      source: 'forecast-derived',
      title: 'High Surface Wind Advisory',
      description: `Observed/forecast wind speed is ${windKmh} km/h. Avoid foliar sprays to prevent drift.`,
    });
  }

  return {
    source,
    provider: 'OpenWeatherMap',
    lastUpdated,
    current,
    forecast,
    spray,
    alerts,
    insights: buildInsights(current, forecast, spray),
  };
}

module.exports = {
  getWeatherBundle,
  validateCoordinates,
  owmIconToLucide,
  setWeatherFetchForTests,
};
