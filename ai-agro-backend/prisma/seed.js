/**
 * Idempotent Database Seed (Truthful Baseline Data Only)
 *
 * Does NOT seed fabricated farmer adoption claims (e.g., 5M+ farmers, 92% accuracy, 3x yield)
 * or unverified testimonials. Seeds core platform metadata, verified official government
 * scheme references, FAQs, and team info.
 */
const { prisma, disconnectPrisma } = require('../src/lib/prisma');

async function main() {
  console.log('Seeding Satyam Agro database (idempotent, verified baseline)...');

  const solutions = [
    {
      title: 'AI Crop Diagnosis',
      description: 'Upload leaf photos for preliminary disease screening and suggested next steps.',
      iconUrl: '/solutions/advisory.png',
      statNumber: 'Vision AI',
      statLabel: 'Leaf Screening Support',
      slug: 'ai-crop-advisory',
    },
    {
      title: 'Soil & Fertilizer Planning',
      description: 'NPK deficit modeling based on Soil Health Card values and crop growth stages.',
      iconUrl: '/solutions/soil.png',
      statNumber: 'NPK + pH',
      statLabel: 'Nutrient Balance Planning',
      slug: 'soil-health-analysis',
    },
    {
      title: 'Weather Intelligence',
      description: 'Location-based forecasts, rain risk notes, and wind-aware spray window guidelines.',
      iconUrl: '/solutions/weather.png',
      statNumber: '5-Day',
      statLabel: 'Forecast & Insights',
      slug: 'weather-intelligence',
    },
    {
      title: 'Market Price Insights',
      description: 'Structured mandi commodity rates synced from Agmarknet with source timestamps.',
      iconUrl: '/solutions/market.png',
      statNumber: 'Agmarknet',
      statLabel: 'Mandi Rate Sync',
      slug: 'market-price-insights',
    },
  ];

  for (const sol of solutions) {
    await prisma.solution.upsert({ where: { slug: sol.slug }, update: sol, create: sol });
  }

  const features = [
    { featureName: 'Crop Disease Screening', description: 'Upload or capture leaf photos to receive preliminary guidance with uncertainty notices.', iconName: 'camera', category: 'Vision' },
    { featureName: 'Yield & ROI Estimator', description: 'Heuristic planning ranges with explicit assumptions and break-even estimates.', iconName: 'brain', category: 'Planning' },
    { featureName: 'Fertilizer Planning', description: 'Soil Health Card NPK & pH deficit calculations mapped to Urea, DAP, and MOP.', iconName: 'flask', category: 'Soil' },
    { featureName: 'Weather & Spray Windows', description: 'Provider forecasts paired with wind, humidity, and rain guidelines.', iconName: 'cloud-rain', category: 'Weather' },
    { featureName: 'Mandi Price Lookup', description: 'Filterable market price tables displaying source and data freshness status.', iconName: 'trending-up', category: 'Market' },
    { featureName: 'Pest Risk & Field Logs', description: 'Separate weather-modeled pest risk scores from verified field observations.', iconName: 'shield', category: 'Alerts' },
  ];

  for (const feat of features) {
    await prisma.aiFeature.upsert({ where: { featureName: feat.featureName }, update: feat, create: feat });
  }

  // Truthful capability summary metrics (no unverified marketing claims)
  const stats = [
    { label: 'Supported Languages', value: '3', unit: 'EN · HI · MR' },
    { label: 'Core Farming Modules', value: '9', unit: 'Tools' },
    { label: 'Weather Forecast Window', value: '5', unit: 'Days' },
    { label: 'Export Formats', value: '3', unit: 'CSV · XLSX · PDF' },
  ];

  for (const stat of stats) {
    await prisma.impactStat.upsert({ where: { label: stat.label }, update: stat, create: stat });
  }

  // Verified official national government schemes (official .gov.in portals)
  const schemes = [
    {
      slug: 'pm-kisan',
      name: 'PM-KISAN (Pradhan Mantri Kisan Samman Nidhi)',
      shortName: 'PM-KISAN',
      description: 'Direct income support scheme for eligible landholding farmer families across India.',
      scope: 'national',
      cropCategories: 'All crops',
      eligibilitySummary: 'Eligible landholding farmer families subject to exclusion criteria. Verify official status on pmkisan.gov.in.',
      benefits: '₹6,000 per year disbursed in three equal installments of ₹2,000 via Direct Benefit Transfer (DBT).',
      applicationSteps: 'Register or check e-KYC on the official PM-KISAN portal or visit your nearest Common Service Centre (CSC).',
      officialSourceUrl: 'https://pmkisan.gov.in/',
      applicationUrl: 'https://pmkisan.gov.in/',
      status: 'published',
      lastReviewedAt: new Date(),
    },
    {
      slug: 'pmfby',
      name: 'Pradhan Mantri Fasal Bima Yojana (PMFBY)',
      shortName: 'PMFBY',
      description: 'Government-sponsored crop insurance supporting farmers against yield losses caused by non-preventable natural risks.',
      scope: 'national',
      cropCategories: 'Notified Kharif, Rabi & Commercial crops',
      eligibilitySummary: 'Farmers cultivating notified crops in notified areas (including tenant/sharecropper eligibility per state rules).',
      benefits: 'Actuarial insurance coverage with capped farmer premium shares (confirm current season cutoff dates officially).',
      applicationSteps: 'Apply via pmfby.gov.in, participating banks, or CSC centers before seasonal enrollment deadlines.',
      officialSourceUrl: 'https://pmfby.gov.in/',
      applicationUrl: 'https://pmfby.gov.in/',
      status: 'published',
      lastReviewedAt: new Date(),
    },
    {
      slug: 'kisan-credit-card',
      name: 'Kisan Credit Card (KCC)',
      shortName: 'KCC',
      description: 'Short-term revolving credit facility helping farmers meet cultivation, post-harvest, and allied expenses.',
      scope: 'national',
      cropCategories: 'All crops & allied activities',
      eligibilitySummary: 'Individual/joint owner-cultivators, tenant farmers, SHGs, and JLGs subject to bank verification.',
      benefits: 'Timely working capital credit with interest subvention subject to prevailing Government of India policy.',
      applicationSteps: 'Submit land records and KYC details at your local cooperative, RRB, or commercial bank branch.',
      officialSourceUrl: 'https://www.myscheme.gov.in/schemes/kcc',
      applicationUrl: 'https://www.myscheme.gov.in/schemes/kcc',
      status: 'published',
      lastReviewedAt: new Date(),
    },
    {
      slug: 'soil-health-card',
      name: 'Soil Health Card Scheme',
      shortName: 'Soil Health Card',
      description: 'Periodic soil testing and nutrient status reports helping farmers apply balanced fertilizers.',
      scope: 'national',
      cropCategories: 'All crops',
      eligibilitySummary: 'Open to farmers nationwide through state agriculture departments and soil testing labs.',
      benefits: 'Soil test-based nutrient status (N, P, K, pH, micronutrients) and crop-wise fertilizer guidance.',
      applicationSteps: 'Request sample collection via your local Krishi Vigyan Kendra (KVK) or state agriculture officer.',
      officialSourceUrl: 'https://soilhealth.dac.gov.in/',
      applicationUrl: 'https://soilhealth.dac.gov.in/',
      status: 'published',
      lastReviewedAt: new Date(),
    },
    {
      slug: 'enam',
      name: 'e-NAM (National Agriculture Market)',
      shortName: 'e-NAM',
      description: 'Pan-India electronic trading portal linking existing APMC mandis for transparent price discovery.',
      scope: 'national',
      cropCategories: 'Notified agricultural commodities',
      eligibilitySummary: 'Farmers registered with e-NAM-integrated APMC mandis.',
      benefits: 'Transparent online bidding and direct payment settlement across integrated mandis.',
      applicationSteps: 'Register online at enam.gov.in or at your local integrated APMC mandi gate.',
      officialSourceUrl: 'https://www.enam.gov.in/',
      applicationUrl: 'https://www.enam.gov.in/',
      status: 'published',
      lastReviewedAt: new Date(),
    },
  ];

  for (const s of schemes) {
    await prisma.governmentScheme.upsert({ where: { slug: s.slug }, update: s, create: s });
  }

  const faqs = [
    {
      slug: 'faq-ai-limitations',
      type: 'faq',
      title: 'Are AI disease detections confirmed diagnoses?',
      summary: 'AI predictions are preliminary screening guidance, not confirmed laboratory diagnoses.',
      body: 'Image-based screening can miss hidden symptoms, nutrient deficiencies, or look-alike diseases. Always verify consequential treatment decisions with a local Krishi Vigyan Kendra (KVK) or qualified agronomist.',
      category: 'Crop AI',
      status: 'published',
      publishedAt: new Date(),
    },
    {
      slug: 'faq-offline-usage',
      type: 'faq',
      title: 'What works offline or on slow connections?',
      summary: 'Cached app shell, drafts, and scan queue work offline; AI inference and live APIs require internet.',
      body: 'Actions queued offline are clearly marked as pending synchronization and are never shown as saved to the server until synced. Signing out clears account-scoped cached data.',
      category: 'Offline',
      status: 'published',
      publishedAt: new Date(),
    },
    {
      slug: 'faq-data-privacy',
      type: 'faq',
      title: 'How is my farm location and data protected?',
      summary: 'Your farms, scans, and chats are strictly scoped to your account.',
      body: 'Precise farm coordinates are protected and aggregated by default in administrative reporting. You can export your personal records or request permanent account deletion from Settings.',
      category: 'Privacy',
      status: 'published',
      publishedAt: new Date(),
    },
  ];

  for (const item of faqs) {
    await prisma.contentItem.upsert({ where: { slug: item.slug }, update: item, create: item });
  }

  const team = [
    {
      name: 'Satyam Wagaskar',
      role: 'Founder & Head of AI',
      bio: 'Building practical AI and data infrastructure focused on Indian smallholder agriculture.',
      photoUrl: '/satyam-new.jpg',
      linkedinUrl: 'https://linkedin.com/in/satyam',
    },
    {
      name: 'Chetan Gawali',
      role: 'Agronomy & Product Engineering',
      bio: 'Focused on sustainable farming workflows and reliable field-ready software systems.',
      photoUrl: '/chetan.jpg',
      linkedinUrl: 'https://linkedin.com/in/chetan',
    },
  ];

  for (const member of team) {
    await prisma.teamMember.upsert({ where: { name: member.name }, update: member, create: member });
  }

  console.log('✅ Seed completed successfully (no unverified marketing claims or fake testimonials seeded).');
}

main()
  .catch((err) => {
    console.error('❌ Seed failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await disconnectPrisma();
  });
