/**
 * AI Service — Dual provider support (Gemini + OpenAI)
 * Primary: Google Gemini | Fallback: OpenAI GPT-4o
 */

const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const OPENAI_API_KEY = process.env.OPENAI_API_KEY;
const ANTHROPIC_API_KEY = process.env.ANTHROPIC_API_KEY;

// ============================================
// STARTUP VALIDATION
// ============================================
if (GEMINI_API_KEY && GEMINI_API_KEY.startsWith('AQ.')) {
  console.error('\\n❌ FATAL: Invalid GEMINI_API_KEY detected.');
  console.error('Keys starting with "AQ." are a known Google AI Studio bug and will return 401 Unauthorized.');
  console.error('Please generate a new working key (it should start with "AIza").\\n');
  throw new Error('Invalid GEMINI_API_KEY format (starts with AQ.)');
}

if (!GEMINI_API_KEY && !OPENAI_API_KEY && !ANTHROPIC_API_KEY) {
  console.warn('\\n⚠️ WARNING: No AI API keys are configured. AI features will fail.\\n');
}

// ============================================
// DISEASE DETECTION
// ============================================

const getDiseaseSystemPrompt = (cropType, stage1Hint) => `You are an expert agricultural pathologist AI. When shown an image of a crop leaf or plant, analyze it and respond ONLY with a valid JSON object. Do not include markdown formatting or code blocks.

The farmer has indicated the crop is: ${cropType}. Use this information to accurately identify diseases specific to this crop.
${stage1Hint ? `\nAn on-device pre-classifier flagged this image with: ${stage1Hint}. Use this as a hint, but verify independently from the image — do not blindly trust it.` : ''}

Required JSON structure:
{
  "detected": true/false,
  "disease": "Disease name or 'Healthy'",
  "confidence": 0-100,
  "severity": "None|Mild|Moderate|Severe|Critical",
  "cropType": "Identified crop type",
  "description": "Brief description of the disease",
  "treatment": {
    "chemical": "Recommended chemical treatment with dosage",
    "organic": "Organic/biological treatment alternative",
    "preventive": "Preventive measures"
  },
  "costEstimate": "Approximate treatment cost in INR per acre",
  "urgency": "Low|Medium|High|Critical"
}

If the image is not a crop/plant, respond with:
{"detected": false, "disease": "Not a crop image", "confidence": 0, "severity": "None", "cropType": "Unknown", "description": "Please upload a clear image of a crop leaf or plant.", "treatment": {"chemical": "N/A", "organic": "N/A", "preventive": "N/A"}, "costEstimate": "N/A", "urgency": "Low"}`;

/**
 * Detect disease using Gemini Vision
 */
async function detectWithGemini(imageBuffer, mimeType, cropType, stage1Hint) {
  const { GoogleGenerativeAI } = require('@google/generative-ai');
  const genAI = new GoogleGenerativeAI(GEMINI_API_KEY);
  const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash' });

  const imagePart = {
    inlineData: {
      data: imageBuffer.toString('base64'),
      mimeType: mimeType || 'image/jpeg',
    },
  };

  const request = {
    contents: [
      { role: 'user', parts: [{ text: getDiseaseSystemPrompt(cropType, stage1Hint) }, imagePart] }
    ],
    generationConfig: {
      temperature: 0.2,
      maxOutputTokens: 1024
    }
  };

  const result = await model.generateContent(request);
  const text = result.response.text();

  // Clean markdown code blocks if present
  const cleaned = text.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
  return JSON.parse(cleaned);
}

/**
 * Detect disease using OpenAI GPT-4o Vision
 */
async function detectWithOpenAI(imageBuffer, mimeType, cropType, stage1Hint) {
  const OpenAI = require('openai');
  const openai = new OpenAI({ apiKey: OPENAI_API_KEY });

  const base64Image = imageBuffer.toString('base64');
  const dataUrl = `data:${mimeType || 'image/jpeg'};base64,${base64Image}`;

  const response = await openai.chat.completions.create({
    model: 'gpt-4o',
    messages: [
      { role: 'system', content: getDiseaseSystemPrompt(cropType, stage1Hint) },
      {
        role: 'user',
        content: [
          { type: 'text', text: 'Analyze this crop image for diseases.' },
          { type: 'image_url', image_url: { url: dataUrl } },
        ],
      },
    ],
    max_tokens: 1000,
  });

  const text = response.choices[0].message.content;
  const cleaned = text.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
  return JSON.parse(cleaned);
}

/**
 * Detect disease using Anthropic Claude 3.5 Sonnet
 */
async function detectWithClaude(imageBuffer, mimeType, cropType, stage1Hint) {
  const Anthropic = require('@anthropic-ai/sdk');
  const anthropic = new Anthropic({ apiKey: ANTHROPIC_API_KEY });

  const base64Image = imageBuffer.toString('base64');
  // Claude expects 'image/jpeg', 'image/png', 'image/gif', or 'image/webp'
  const mediaType = mimeType || 'image/jpeg';

  const response = await anthropic.messages.create({
    model: 'claude-3-5-sonnet-20241022',
    max_tokens: 1000,
    system: getDiseaseSystemPrompt(cropType, stage1Hint),
    messages: [
      {
        role: 'user',
        content: [
          {
            type: 'image',
            source: {
              type: 'base64',
              media_type: mediaType,
              data: base64Image,
            },
          },
          {
            type: 'text',
            text: 'Analyze this crop image for diseases.',
          },
        ],
      },
    ],
  });

  const text = response.content[0].text;
  const cleaned = text.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
  return JSON.parse(cleaned);
}

/**
 * Detect disease with fallback (Claude → Gemini → OpenAI)
 */
async function detectDisease(imageBuffer, mimeType, cropType = 'Unknown', stage1Hint = null) {
  // Try Claude first
  if (ANTHROPIC_API_KEY) {
    try {
      console.log('🔬 Attempting disease detection with Claude...');
      const result = await detectWithClaude(imageBuffer, mimeType, cropType, stage1Hint);
      result._provider = 'claude';
      return result;
    } catch (err) {
      console.warn('⚠️ Claude failed, trying Gemini fallback:', err.message);
    }
  }

  // Fallback to Gemini
  if (GEMINI_API_KEY) {
    try {
      console.log('🔬 Attempting disease detection with Gemini...');
      const result = await detectWithGemini(imageBuffer, mimeType, cropType, stage1Hint);
      result._provider = 'gemini';
      return result;
    } catch (err) {
      console.warn('⚠️ Gemini failed, trying OpenAI fallback:', err.message);
    }
  }

  // Fallback to OpenAI
  if (OPENAI_API_KEY) {
    try {
      console.log('🔬 Attempting disease detection with OpenAI...');
      const result = await detectWithOpenAI(imageBuffer, mimeType, cropType, stage1Hint);
      result._provider = 'openai';
      return result;
    } catch (err) {
      console.error('❌ OpenAI also failed:', err.message);
      throw new Error('All AI providers failed. Please try again.');
    }
  }

  throw new Error('No AI API keys configured. Set ANTHROPIC_API_KEY, GEMINI_API_KEY or OPENAI_API_KEY in .env');
}

// ============================================
// CHAT (Crop Doctor)
// ============================================

const CHAT_SYSTEM_PROMPT = `You are "Crop AI", an expert agricultural assistant for Indian farmers. You specialize in:
- Crop disease identification and treatment
- Fertilizer recommendations based on soil and crop type
- Pest management and IPM strategies
- Irrigation scheduling
- Weather-based farming advice
- Government schemes for farmers (PM-KISAN, KCC, Crop Insurance)
- Crop planning and rotation
- Market price guidance

Rules:
1. Always respond in the language the farmer writes in (English, Hindi, or Marathi)
2. Give practical, actionable advice with specific product names and dosages
3. Include approximate costs in INR when relevant
4. Be concise but thorough
5. If unsure, recommend consulting a local Krishi Vigyan Kendra (KVK)
6. When discussing chemicals, always mention safety precautions
7. Consider the farmer's location and season when giving advice`;

/**
 * Chat with Gemini
 */
async function chatWithGemini(messages, userLanguage) {
  const { GoogleGenerativeAI } = require('@google/generative-ai');
  const genAI = new GoogleGenerativeAI(GEMINI_API_KEY);
  const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash' });

  const systemInstruction = CHAT_SYSTEM_PROMPT +
    `\n\nPreferred language: ${userLanguage === 'hi' ? 'Hindi' : userLanguage === 'mr' ? 'Marathi' : 'English'}`;

  // Convert message history for Gemini format
  const history = messages.slice(0, -1).map(m => ({
    role: m.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: m.content }],
  }));

  const chat = model.startChat({ history, systemInstruction });
  const lastMessage = messages[messages.length - 1];

  let parts = [];
  if (lastMessage.imageBuffer) {
    parts.push({
      inlineData: {
        data: lastMessage.imageBuffer.toString('base64'),
        mimeType: lastMessage.mimeType || 'image/jpeg',
      },
    });
  }
  parts.push({ text: lastMessage.content || 'What can you tell me about this image?' });

  const result = await chat.sendMessage(parts);
  return result.response.text();
}

/**
 * Chat with OpenAI
 */
async function chatWithOpenAI(messages, userLanguage) {
  const OpenAI = require('openai');
  const openai = new OpenAI({ apiKey: OPENAI_API_KEY });

  const systemMessage = CHAT_SYSTEM_PROMPT +
    `\n\nPreferred language: ${userLanguage === 'hi' ? 'Hindi' : userLanguage === 'mr' ? 'Marathi' : 'English'}`;

  const formattedMessages = [
    { role: 'system', content: systemMessage },
    ...messages.map(m => {
      if (m.imageBuffer) {
        const base64 = m.imageBuffer.toString('base64');
        return {
          role: m.role,
          content: [
            { type: 'text', text: m.content || 'What can you tell me about this image?' },
            { type: 'image_url', image_url: { url: `data:${m.mimeType || 'image/jpeg'};base64,${base64}` } },
          ],
        };
      }
      return { role: m.role, content: m.content };
    }),
  ];

  const response = await openai.chat.completions.create({
    model: 'gpt-4o',
    messages: formattedMessages,
    max_tokens: 2000,
  });

  return response.choices[0].message.content;
}

/**
 * Chat with fallback (Gemini → OpenAI)
 */
async function chat(messages, userLanguage = 'en') {
  if (GEMINI_API_KEY) {
    try {
      return { response: await chatWithGemini(messages, userLanguage), provider: 'gemini' };
    } catch (err) {
      console.warn('⚠️ Gemini chat failed, trying OpenAI:', err.message);
    }
  }

  if (OPENAI_API_KEY) {
    try {
      return { response: await chatWithOpenAI(messages, userLanguage), provider: 'openai' };
    } catch (err) {
      console.error('❌ OpenAI chat also failed:', err.message);
      throw new Error('Both AI providers failed.');
    }
  }

  throw new Error('No AI API keys configured.');
}

// ============================================
// FERTILIZER RECOMMENDATION
// ============================================

async function getFertilizerRecommendation(soilData, crop, growthStage, language = 'en') {
  const prompt = `As an expert agronomist, recommend fertilizer based on these inputs. Respond ONLY with valid JSON, no markdown.

Soil Data:
- Nitrogen (N): ${soilData.nitrogen} kg/ha
- Phosphorus (P): ${soilData.phosphorus} kg/ha
- Potassium (K): ${soilData.potassium} kg/ha
- pH: ${soilData.ph}
- Soil Type: ${soilData.soilType}

Crop: ${crop}
Growth Stage: ${growthStage}
Language: ${language === 'hi' ? 'Hindi' : language === 'mr' ? 'Marathi' : 'English'}

Required JSON format:
{
  "fertilizer": "Primary fertilizer name",
  "quantity": "Amount per acre",
  "cost": "Approximate cost in INR",
  "applicationMethod": "How to apply",
  "timing": "When to apply",
  "alternatives": [{"name": "...", "quantity": "...", "cost": "..."}],
  "warnings": "Safety warnings if any"
}`;

  if (GEMINI_API_KEY) {
    try {
      const { GoogleGenAI, Type } = require('@google/genai');
      const ai = new GoogleGenAI({ apiKey: GEMINI_API_KEY });
      
      const responseSchema = {
        type: Type.OBJECT,
        properties: {
          fertilizer: { type: Type.STRING },
          quantity: { type: Type.STRING },
          cost: { type: Type.STRING },
          applicationMethod: { type: Type.STRING },
          timing: { type: Type.STRING },
          alternatives: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                name: { type: Type.STRING },
                quantity: { type: Type.STRING },
                cost: { type: Type.STRING }
              }
            }
          },
          warnings: { type: Type.STRING }
        }
      };

      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: responseSchema,
          temperature: 0.3,
          topK: 40
        }
      });
      return JSON.parse(response.text);
    } catch (err) {
      console.warn('Gemini fertilizer failed:', err.message);
    }
  }

  if (OPENAI_API_KEY) {
    const OpenAI = require('openai');
    const openai = new OpenAI({ apiKey: OPENAI_API_KEY });
    const response = await openai.chat.completions.create({
      model: 'gpt-4o',
      messages: [{ role: 'user', content: prompt }],
      max_tokens: 1000,
    });
    const text = response.choices[0].message.content.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
    return JSON.parse(text);
  }

  throw new Error('No AI API keys configured.');
}

// ============================================
// PEST RISK PREDICTION
// ============================================

async function getPestRiskPrediction(weatherData, crop, growthStage, language = 'en') {
  const prompt = `As an expert entomologist, predict pest risks based on these inputs. Respond ONLY with valid JSON, no markdown.

Weather Data:
- Temperature: ${weatherData.temperature} °C
- Humidity: ${weatherData.humidity}%
- Rainfall: ${weatherData.rainfall} mm

Crop: ${crop}
Growth Stage: ${growthStage}
Language: ${language === 'hi' ? 'Hindi' : language === 'mr' ? 'Marathi' : 'English'}

Required JSON format:
{
  "pestName": "Most likely pest name",
  "riskLevel": "Low|Medium|High",
  "timeframe": "When the outbreak is likely to happen",
  "reasoning": "Why this pest is a risk based on the weather conditions",
  "preventiveMeasures": ["measure 1", "measure 2"],
  "treatmentProducts": ["product 1", "product 2"]
}`;

  if (GEMINI_API_KEY) {
    try {
      const { GoogleGenerativeAI } = require('@google/generative-ai');
      const genAI = new GoogleGenerativeAI(GEMINI_API_KEY);
      const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash' });
      const result = await model.generateContent({
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: {
          responseMimeType: 'application/json',
          temperature: 0.3,
          topK: 40,
          maxOutputTokens: 2048
        }
      });
      const text = result.response.text().replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
      return JSON.parse(text);
    } catch (err) {
      console.warn('Gemini pest risk failed:', err.message);
    }
  }

  if (OPENAI_API_KEY) {
    const OpenAI = require('openai');
    const openai = new OpenAI({ apiKey: OPENAI_API_KEY });
    const response = await openai.chat.completions.create({
      model: 'gpt-4o',
      messages: [{ role: 'user', content: prompt }],
      max_tokens: 1000,
    });
    const text = response.choices[0].message.content.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
    return JSON.parse(text);
  }

  throw new Error('No AI API keys configured.');
}

// ============================================
// CROP CALENDAR GENERATION
// ============================================

async function getCropCalendar(crop, sowingDate, region, language = 'en') {
  const prompt = `As an expert agronomist, generate a day-by-day crop calendar based on these inputs. Respond ONLY with valid JSON, no markdown.

Crop: ${crop}
Sowing Date: ${sowingDate}
Region: ${region}
Language: ${language === 'hi' ? 'Hindi' : language === 'mr' ? 'Marathi' : 'English'}

Required JSON format:
{
  "cropName": "Name of the crop",
  "estimatedDuration": "Total duration e.g. 120 days",
  "harvestDateWindow": "e.g. Mid-October to Late-October",
  "phases": [
    {
      "phaseName": "e.g. Sowing & Germination",
      "timeframe": "e.g. Day 1 - Day 10",
      "description": "Brief description of the phase",
      "keyTasks": ["task 1", "task 2"]
    }
  ]
}
Ensure you have 4-6 distinct phases covering the entire lifecycle.`;

  if (GEMINI_API_KEY) {
    try {
      const { GoogleGenAI, Type } = require('@google/genai');
      const ai = new GoogleGenAI({ apiKey: GEMINI_API_KEY });
      
      const responseSchema = {
        type: Type.OBJECT,
        properties: {
          cropName: { type: Type.STRING },
          estimatedDuration: { type: Type.STRING },
          harvestDateWindow: { type: Type.STRING },
          phases: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                phaseName: { type: Type.STRING },
                timeframe: { type: Type.STRING },
                description: { type: Type.STRING },
                keyTasks: { type: Type.ARRAY, items: { type: Type.STRING } }
              }
            }
          }
        }
      };

      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: responseSchema,
          temperature: 0.3,
          topK: 40
        }
      });
      return JSON.parse(response.text);
    } catch (err) {
      console.warn('Gemini crop calendar failed:', err.message);
    }
  }

  if (OPENAI_API_KEY) {
    const OpenAI = require('openai');
    const openai = new OpenAI({ apiKey: OPENAI_API_KEY });
    const response = await openai.chat.completions.create({
      model: 'gpt-4o',
      messages: [{ role: 'user', content: prompt }],
      max_tokens: 1500,
    });
    const text = response.choices[0].message.content.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
    return JSON.parse(text);
  }

  throw new Error('No AI API keys configured.');
}

// ============================================
// YIELD & PROFIT ESTIMATOR
// ============================================

async function getYieldEstimate(data, language = 'en') {
  const prompt = `As an agricultural economics AI, estimate yield and profit based on these inputs. Respond ONLY with valid JSON, no markdown.

Crop: ${data.crop}
Farm Size: ${data.farmSize} acres
Expected Market Price: ₹${data.expectedPrice} per quintal
Investment/Cost: ₹${data.investmentCost}
Region: ${data.region}
Language: ${language === 'hi' ? 'Hindi' : language === 'mr' ? 'Marathi' : 'English'}

Required JSON format:
{
  "estimatedYield": "e.g. 20-25 Quintals",
  "grossIncome": "e.g. ₹50,000",
  "netProfit": "e.g. ₹30,000",
  "roi": "e.g. 150%",
  "riskFactors": ["Risk 1", "Risk 2"],
  "tipsToImprove": ["Tip 1", "Tip 2"]
}`;

  if (GEMINI_API_KEY) {
    try {
      const { GoogleGenerativeAI } = require('@google/generative-ai');
      const genAI = new GoogleGenerativeAI(GEMINI_API_KEY);
      const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash' });
      const result = await model.generateContent({
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: {
          responseMimeType: 'application/json',
          temperature: 0.3,
          topK: 40,
          maxOutputTokens: 2048
        }
      });
      const text = result.response.text().replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
      return JSON.parse(text);
    } catch (err) {
      console.warn('Gemini yield estimate failed:', err.message);
    }
  }

  if (OPENAI_API_KEY) {
    const OpenAI = require('openai');
    const openai = new OpenAI({ apiKey: OPENAI_API_KEY });
    const response = await openai.chat.completions.create({
      model: 'gpt-4o',
      messages: [{ role: 'user', content: prompt }],
      max_tokens: 1000,
    });
    const text = response.choices[0].message.content.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
    return JSON.parse(text);
  }

  throw new Error('No AI API keys configured.');
}

// ============================================
// GOVERNMENT SCHEME FINDER
// ============================================

async function getGovernmentSchemes(data, language = 'en') {
  const prompt = `As an agricultural policy expert for India, recommend relevant government schemes based on these inputs. Respond ONLY with valid JSON, no markdown.

Farmer Profile:
- State: ${data.state}
- Farm Size: ${data.farmSize} acres
- Primary Crop: ${data.crop}
- Caste/Category: ${data.category || 'General'}
- Gender: ${data.gender || 'Male'}
Language: ${language === 'hi' ? 'Hindi' : language === 'mr' ? 'Marathi' : 'English'}

Required JSON format:
{
  "schemes": [
    {
      "name": "Scheme Name",
      "eligibility": "Brief eligibility criteria matching the profile",
      "benefits": "Key benefits",
      "applicationProcess": "How to apply (portal name or office)"
    }
  ]
}
Return up to 4 highly relevant schemes.`;

  if (GEMINI_API_KEY) {
    try {
      const { GoogleGenerativeAI } = require('@google/generative-ai');
      const genAI = new GoogleGenerativeAI(GEMINI_API_KEY);
      const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash' });
      const result = await model.generateContent({
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: {
          responseMimeType: 'application/json',
          temperature: 0.3,
          topK: 40,
          maxOutputTokens: 2048
        }
      });
      const text = result.response.text().replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
      return JSON.parse(text);
    } catch (err) {
      console.warn('Gemini scheme finder failed:', err.message);
    }
  }

  if (OPENAI_API_KEY) {
    const OpenAI = require('openai');
    const openai = new OpenAI({ apiKey: OPENAI_API_KEY });
    const response = await openai.chat.completions.create({
      model: 'gpt-4o',
      messages: [{ role: 'user', content: prompt }],
      max_tokens: 1000,
    });
    const text = response.choices[0].message.content.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
    return JSON.parse(text);
  }

  throw new Error('No AI API keys configured.');
}

module.exports = {
  detectDisease,
  chat,
  getFertilizerRecommendation,
  getPestRiskPrediction,
  getCropCalendar,
  getYieldEstimate,
  getGovernmentSchemes,
};
