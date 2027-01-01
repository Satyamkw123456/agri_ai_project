/**
 * Multilingual Voice-to-Calendar Task Parser (English / Hindi / Marathi)
 *
 * Extracts structured task fields deterministically without requiring a cloud LLM call,
 * while flagging ambiguous interpretations so the UI ALWAYS shows an editable preview
 * and asks for confirmation before saving.
 *
 * Examples supported:
 * - "Add irrigation tomorrow at 8 AM."
 * - "कल सुबह आठ बजे सिंचाई का काम जोड़ो।"
 * - "उद्या सकाळी आठ वाजता पाणी देण्याची नोंद करा."
 */

const ACTIVITY_KEYWORDS = [
  {
    type: 'irrigation',
    label: { en: 'Irrigation', hi: 'सिंचाई', mr: 'पाणी देणे' },
    patterns: [
      /\birrigat\w*\b/i,
      /\bwater(?:ing)?\b/i,
      /सिंचाई/,
      /पानी\s*देना|पानी/,
      /पाणी\s*देण्याची|पाणी\s*देणे|पाणी|सिंचन/,
    ],
  },
  {
    type: 'fertilizer',
    label: { en: 'Fertilizer Application', hi: 'उर्वरक / खाद डालना', mr: 'खत टाकणे' },
    patterns: [
      /\bfertiliz\w*\b/i,
      /\burea\b|\bdap\b|\bmop\b|\bnpk\b|\bmanure\b|\bcompost\b/i,
      /खाद|उर्वरक|यूरिया|डीएपी/,
      /खत|युरिया|डीएपी/,
    ],
  },
  {
    type: 'sowing',
    label: { en: 'Sowing', hi: 'बुवाई', mr: 'पेरणी' },
    patterns: [/\bsow(?:ing)?\b|\bplant(?:ing)?\b|\bseed(?:ing)?\b/i, /बुवाई|बोना|बीज/, /पेरणी|बीज/],
  },
  {
    type: 'harvest',
    label: { en: 'Harvesting', hi: 'कटाई', mr: 'कापणी' },
    patterns: [/\bharvest\w*\b/i, /कटाई|तुड़ाई/, /कापणी|काढणी/],
  },
  {
    type: 'soil_test',
    label: { en: 'Soil Testing', hi: 'मिट्टी परीक्षण', mr: 'माती परीक्षण' },
    patterns: [/\bsoil\s*test\w*\b|\bsoil\s*sample\b/i, /मिट्टी\s*(?:जांच|परीक्षण)/, /माती\s*(?:तपासणी|परीक्षण)/],
  },
  {
    type: 'inspection',
    label: { en: 'Crop Inspection / Scouting', hi: 'फसल निरीक्षण', mr: 'पीक पाहणी' },
    patterns: [/\binspect\w*\b|\bscout\w*\b|\bcheck\s*crop\b|\bpest\b|\bspray\w*\b/i, /निरीक्षण|कीट|स्प्रे|छिड़काव/, /पाहणी|कीड|फवारणी/],
  },
];

const HINDI_MARATHI_NUMBERS = new Map([
  ['एक', 1], ['दो', 2], ['दोन', 2], ['तीन', 3], ['चार', 4], ['पांच', 5], ['पाँच', 5], ['पाच', 5],
  ['छह', 6], ['छ:', 6], ['सहा', 6], ['सात', 7], ['आठ', 8], ['नौ', 9], ['नऊ', 9],
  ['दस', 10], ['दहा', 10], ['ग्यारह', 11], ['अकरा', 11], ['बारह', 12], ['बारा', 12],
]);

const KNOWN_CROPS = [
  { key: 'Wheat', re: /\bwheat\b|गेहूं|गहू/i },
  { key: 'Rice', re: /\brice\b|\bpaddy\b|धान|चावल|भात|तांदूळ/i },
  { key: 'Cotton', re: /\bcotton\b|कपास|कापूस/i },
  { key: 'Soybean', re: /\bsoy(?:bean|a)?\b|सोयाबीन/i },
  { key: 'Onion', re: /\bonion\b|प्याज|कांदा/i },
  { key: 'Tomato', re: /\btomato\b|टमाटर|टोमॅटो/i },
  { key: 'Potato', re: /\bpotato\b|आलू|बटाटा/i },
  { key: 'Sugarcane', re: /\bsugarcane\b|गन्ना|ऊस/i },
  { key: 'Maize', re: /\bmaize\b|\bcorn\b|मक्का|मका/i },
  { key: 'Pomegranate', re: /\bpomegranate\b|अनार|डाळिंब/i },
  { key: 'Grapes', re: /\bgrapes?\b|अंगूर|द्राक्षे/i },
  { key: 'Chilli', re: /\bchill?i\b|मिर्च|मिरची/i },
];

const WEEKDAYS = [
  { day: 0, re: /\bsunday\b|रविवार/i },
  { day: 1, re: /\bmonday\b|सोमवार/i },
  { day: 2, re: /\btuesday\b|मंगलवार|मंगळवार/i },
  { day: 3, re: /\bwednesday\b|बुधवार/i },
  { day: 4, re: /\bthursday\b|गुरुवार/i },
  { day: 5, re: /\bfriday\b|शुक्रवार/i },
  { day: 6, re: /\bsaturday\b|शनिवार/i },
];

function formatDateYmd(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getBaseLocalDate(now = new Date()) {
  // Use Asia/Kolkata offset (+05:30) safely so voice "tomorrow" matches Indian farmer calendar day
  const istString = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);
  const [y, m, d] = istString.split('-').map(Number);
  return new Date(y, m - 1, d);
}

function detectLanguageHint(text, preferredLang = 'en') {
  if (/[\u0900-\u097F]/.test(text)) {
    if (/उद्या|आजचा|पाणी\s*देण्याची|नोंद|करा|सकाळी|वाजता|पेरणी|कापणी|दुपारी|संध्याकाळी|रात्री|शेतात/.test(text)) {
      return 'mr';
    }
    return 'hi';
  }
  return ['en', 'hi', 'mr'].includes(preferredLang) ? preferredLang : 'en';
}

function parseRelativeDate(text, baseDate) {
  const lower = text.toLowerCase();
  const d = new Date(baseDate.getTime());

  // Day after tomorrow
  if (/\bday after tomorrow\b|परसों|परवा/i.test(text)) {
    d.setDate(d.getDate() + 2);
    return { date: formatDateYmd(d), matched: true, explicit: true };
  }
  // Tomorrow
  if (/\btomorrow\b|\btmrw\b|उद्या|कल/i.test(text)) {
    d.setDate(d.getDate() + 1);
    return { date: formatDateYmd(d), matched: true, explicit: true };
  }
  // Today
  if (/\btoday\b|आज/i.test(text)) {
    return { date: formatDateYmd(d), matched: true, explicit: true };
  }
  // Next week
  if (/\bnext week\b|अगले हफ्ते|पुढच्या आठवड्यात/i.test(text)) {
    d.setDate(d.getDate() + 7);
    return { date: formatDateYmd(d), matched: true, explicit: false };
  }
  // Explicit YYYY-MM-DD
  const isoMatch = text.match(/\b(20\d{2})-(\d{1,2})-(\d{1,2})\b/);
  if (isoMatch) {
    return {
      date: `${isoMatch[1]}-${String(isoMatch[2]).padStart(2, '0')}-${String(isoMatch[3]).padStart(2, '0')}`,
      matched: true,
      explicit: true,
    };
  }
  // "in N days"
  const inDaysMatch = lower.match(/\bin\s+(\d{1,2})\s+days?\b/);
  if (inDaysMatch) {
    d.setDate(d.getDate() + Number(inDaysMatch[1]));
    return { date: formatDateYmd(d), matched: true, explicit: true };
  }
  // Weekday match
  for (const w of WEEKDAYS) {
    if (w.re.test(text)) {
      const diff = (w.day - d.getDay() + 7) % 7 || 7;
      d.setDate(d.getDate() + diff);
      return { date: formatDateYmd(d), matched: true, explicit: true };
    }
  }

  return { date: formatDateYmd(d), matched: false, explicit: false };
}

function parseTime(text) {
  const isMorning = /\bam\b|\bmorning\b|सुबह|सकाळी|सकाळ/i.test(text);
  const isAfternoon = /\bafternoon\b|\bnoon\b|दोपहर|दुपारी/i.test(text);
  const isEvening = /\bevening\b|\bnight\b|\bpm\b|शाम|संध्याकाळी|रात्री|रात/i.test(text);

  // Match explicit numeric time like "8:30 AM", "8 AM", "14:00", "8 बजे", "8 वाजता"
  const numMatch = text.match(/\b(\d{1,2})(?::(\d{2}))?\s*(a\.?m\.?|p\.?m\.?|बजे|वाजता)?\b/i);
  if (numMatch && (numMatch[2] || numMatch[3] || /\bat\s+\d{1,2}\b/i.test(text))) {
    let hour = Number(numMatch[1]);
    const minute = numMatch[2] ? Number(numMatch[2]) : 0;
    const meridiem = (numMatch[3] || '').toLowerCase();
    if (hour >= 0 && hour <= 23 && minute >= 0 && minute <= 59) {
      if (meridiem.startsWith('p') || isEvening || (isAfternoon && hour < 12 && hour !== 12)) {
        if (hour < 12) hour += 12;
      } else if ((meridiem.startsWith('a') || isMorning) && hour === 12) {
        hour = 0;
      }
      return {
        time: `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`,
        matched: true,
      };
    }
  }

  // Match Devanagari number words ("आठ बजे", "आठ वाजता", "सहा वाजता")
  for (const [word, val] of HINDI_MARATHI_NUMBERS.entries()) {
    if (text.includes(word) && (/बजे|वाजता/.test(text) || isMorning || isEvening || isAfternoon)) {
      let hour = val;
      if ((isEvening || (isAfternoon && hour < 12)) && hour < 12) hour += 12;
      return { time: `${String(hour).padStart(2, '0')}:00`, matched: true };
    }
  }

  if (isMorning) return { time: '08:00', matched: true };
  if (isAfternoon) return { time: '14:00', matched: true };
  if (isEvening) return { time: '17:00', matched: true };

  return { time: '08:00', matched: false };
}

function parseVoiceCalendarTask(rawTranscript, { preferredLang = 'en', farms = [], now = new Date() } = {}) {
  const transcript = String(rawTranscript || '').trim();
  const detectedLang = detectLanguageHint(transcript, preferredLang);
  const baseDate = getBaseLocalDate(now);

  if (!transcript) {
    return {
      transcript: '',
      detectedLanguage: detectedLang,
      activityType: 'other',
      title: '',
      date: formatDateYmd(baseDate),
      time: '08:00',
      farmId: null,
      farmName: null,
      crop: null,
      notes: '',
      confidence: 0,
      needsClarification: true,
      clarificationQuestions: ['Please speak or type the task you want to add.'],
    };
  }

  // 1. Detect activity type
  let activityType = 'other';
  let title = transcript.slice(0, 80);
  let matchedActivity = false;

  for (const item of ACTIVITY_KEYWORDS) {
    if (item.patterns.some((re) => re.test(transcript))) {
      activityType = item.type;
      title = item.label[detectedLang] || item.label.en;
      matchedActivity = true;
      break;
    }
  }

  // 2. Detect crop
  let crop = null;
  for (const c of KNOWN_CROPS) {
    if (c.re.test(transcript)) {
      crop = c.key;
      break;
    }
  }

  // 3. Match user's farm name if spoken
  let matchedFarm = null;
  const lower = transcript.toLowerCase();
  for (const f of farms) {
    if (f?.name && f.name.length >= 2 && lower.includes(f.name.toLowerCase())) {
      matchedFarm = f;
      break;
    }
  }

  // 4. Date & Time
  const dateParsed = parseRelativeDate(transcript, baseDate);
  const timeParsed = parseTime(transcript);

  if (matchedActivity && crop) {
    title = `${title} — ${crop}`;
  } else if (matchedActivity && matchedFarm?.name) {
    title = `${title} (${matchedFarm.name})`;
  }

  // 5. Confidence & Clarification prompts
  const clarificationQuestions = [];
  if (!matchedActivity) {
    clarificationQuestions.push('Confirm the activity type (e.g., irrigation, fertilizer, sowing, or note).');
  }
  if (!dateParsed.matched) {
    clarificationQuestions.push('No date was detected — defaulted to today. Please confirm the date.');
  }
  if (!timeParsed.matched) {
    clarificationQuestions.push('No time was detected — defaulted to 08:00 AM. Please confirm the time.');
  }

  let confidence = 0.3;
  if (matchedActivity) confidence += 0.35;
  if (dateParsed.matched) confidence += 0.2;
  if (timeParsed.matched) confidence += 0.15;

  return {
    transcript,
    detectedLanguage: detectedLang,
    activityType,
    title,
    date: dateParsed.date,
    time: timeParsed.time,
    startAt: `${dateParsed.date}T${timeParsed.time}:00+05:30`,
    farmId: matchedFarm?.id || null,
    farmName: matchedFarm?.name || null,
    crop: crop || matchedFarm?.cropType || null,
    notes: transcript,
    confidence: Number(Math.min(1, confidence).toFixed(2)),
    needsClarification: clarificationQuestions.length > 0,
    clarificationQuestions,
    timezone: 'Asia/Kolkata',
  };
}

module.exports = {
  parseVoiceCalendarTask,
  detectLanguageHint,
};
