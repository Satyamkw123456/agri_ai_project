import { NextResponse } from 'next/server';
import Anthropic from '@anthropic-ai/sdk';

const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
});

const WEATHER_SYSTEM_PROMPT = `You are an expert agrometeorologist advising Indian smallholder farmers. Your advice must be specific, practical, and actionable — never generic.

You receive: weather forecast JSON + farmer's crop type + growth stage + state/district.

Respond ONLY with this JSON:
{
  "summary": "One plain-language sentence farmers will immediately understand",
  "farmingActions": [
    { "action": "What to do now", "reason": "Why in simple terms", "urgency": "IMMEDIATE | TODAY | THIS_WEEK", "icon": "spray | irrigate | harvest | protect | fertilize | wait" }
  ],
  "sprayWindow": { "safe": true/false, "status": "e.g. Good | Bad", "recommendation": "e.g. Tomorrow 6am-9am", "avoidReason": "Wind 18kmh" },
  "irrigationAdvice": { "needed": true/false, "litersPerAcre": 1000, "bestTime": "Early morning" },
  "pestRisk": { "level": "LOW | MEDIUM | HIGH", "likelyPests": ["Aphids"], "preventiveAction": "Specific step" },
  "weekAlerts": [{ "day": "Wednesday", "alert": "Heavy rain 28mm. Cover stored grain.", "severity": "HIGH" }]
}`;

function mapWeatherCodeToIcon(code: number): string {
  if (code === 0) return 'sun';
  if (code === 1 || code === 2) return 'cloud-sun';
  if (code === 3) return 'cloud';
  if ([45, 48].includes(code)) return 'cloud-fog';
  if ([51, 53, 55, 56, 57].includes(code)) return 'cloud-drizzle';
  if ([61, 63, 65, 66, 67, 80, 81, 82].includes(code)) return 'cloud-rain';
  if ([71, 73, 75, 77, 85, 86].includes(code)) return 'snowflake';
  if ([95, 96, 99].includes(code)) return 'cloud-lightning';
  return 'sun';
}

function mapWeatherCodeToDesc(code: number): string {
  if (code === 0) return 'Clear';
  if (code === 1 || code === 2) return 'Partly Cloudy';
  if (code === 3) return 'Overcast';
  if ([45, 48].includes(code)) return 'Fog';
  if ([51, 53, 55, 56, 57].includes(code)) return 'Drizzle';
  if ([61, 63, 65, 66, 67, 80, 81, 82].includes(code)) return 'Rain';
  if ([71, 73, 75, 77, 85, 86].includes(code)) return 'Snow';
  if ([95, 96, 99].includes(code)) return 'Thunderstorm';
  return 'Clear';
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const lat = searchParams.get('lat') || '18.52';
  const lon = searchParams.get('lon') || '73.86';
  const cropType = searchParams.get('cropType') || 'Unknown';
  const growthStage = searchParams.get('growthStage') || 'Unknown';

  try {
    const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&daily=temperature_2m_max,temperature_2m_min,weathercode,windspeed_10m_max,precipitation_sum&current_weather=true&timezone=auto`;
    const weatherRes = await fetch(weatherUrl);
    
    if (!weatherRes.ok) {
      throw new Error('Failed to fetch from Open-Meteo');
    }
    
    const weatherData = await weatherRes.json();
    
    // Transform Open-Meteo format to frontend format
    const current = {
      temperature: weatherData.current_weather.temperature,
      condition: mapWeatherCodeToDesc(weatherData.current_weather.weathercode),
      icon: mapWeatherCodeToIcon(weatherData.current_weather.weathercode),
      windSpeed: weatherData.current_weather.windspeed,
      humidity: 65, // Mocked as open-meteo current_weather doesn't include humidity
      precipitation: weatherData.daily.precipitation_sum[0] || 0,
    };

    const forecastList = weatherData.daily.time.map((time: string, index: number) => ({
      date: time,
      tempMax: weatherData.daily.temperature_2m_max[index],
      tempMin: weatherData.daily.temperature_2m_min[index],
      desc: mapWeatherCodeToDesc(weatherData.daily.weathercode[index]),
      icon: mapWeatherCodeToIcon(weatherData.daily.weathercode[index]),
    }));

    // Call Claude for AI Advisory
    const promptData = {
      weatherForecast: forecastList,
      cropType,
      growthStage,
    };

    let aiAdvice = null;

    if (process.env.ANTHROPIC_API_KEY) {
      try {
        const message = await anthropic.messages.create({
          model: 'claude-3-5-sonnet-20241022',
          max_tokens: 1024,
          system: WEATHER_SYSTEM_PROMPT,
          messages: [
            {
              role: 'user',
              content: JSON.stringify(promptData)
            }
          ]
        });

        const content = message.content[0].type === 'text' ? message.content[0].text : '{}';
        aiAdvice = JSON.parse(content);
      } catch (e) {
        console.error('Failed to parse Claude JSON or fetch from Anthropic', e);
      }
    }

    if (!aiAdvice) {
      aiAdvice = {
        summary: "Unable to generate AI advice at this time.",
        farmingActions: [],
        sprayWindow: { safe: false, status: "Unknown", recommendation: "Please check weather conditions locally." },
        irrigationAdvice: null,
        pestRisk: null,
        weekAlerts: []
      };
    }

    return NextResponse.json({
      current,
      forecast: forecastList,
      aiAdvice
    });
  } catch (error: unknown) {
    console.error('Weather API Error:', error);
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Internal Server Error' }, { status: 500 });
  }
}
