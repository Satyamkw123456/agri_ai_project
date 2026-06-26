const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  console.log('Seeding data...');

  // Solutions
  const solutions = [
    {
      title: 'AI Crop Advisory',
      description: 'Instant disease recognition from smartphone camera.',
      iconUrl: '/icons/advisory.png',
      statNumber: '30+',
      statLabel: 'Diseases Detected',
      slug: 'ai-crop-advisory'
    },
    {
      title: 'Soil Health Analysis',
      description: 'IoT and satellite data for soil nutrient maps.',
      iconUrl: '/icons/soil.png',
      statNumber: 'NPK',
      statLabel: 'Nutrient Monitoring',
      slug: 'soil-health-analysis'
    },
    {
      title: 'Weather Intelligence',
      description: 'Micro-climate predictions specific to your exact plot.',
      iconUrl: '/icons/weather.png',
      statNumber: '48h',
      statLabel: 'Precise Forecast',
      slug: 'weather-intelligence'
    },
    {
      title: 'Market Price Insights',
      description: 'Historically accurate price trends across major Mandis.',
      iconUrl: '/icons/market.png',
      statNumber: '100%',
      statLabel: 'Hourly Updates',
      slug: 'market-price-insights'
    }
  ];

  for (const sol of solutions) {
    await prisma.solution.upsert({
      where: { slug: sol.slug },
      update: sol,
      create: sol,
    });
  }

  // AI Features
  const features = [
    { featureName: 'Crop Disease Detection', description: 'Real-time computer vision diagnosis.', iconName: 'camera', category: 'Vision' },
    { featureName: 'Yield Prediction', description: 'Forecast harvest tonnage accurately.', iconName: 'brain', category: 'Analytics' },
    { featureName: 'Soil NPK Analysis', description: 'Monitor nitrogen, phosphorus, and potassium.', iconName: 'flask', category: 'Sensors' },
    { featureName: 'Rain Forecast', description: 'Hourly precipitation tracking.', iconName: 'cloud-rain', category: 'Weather' },
    { featureName: 'Mandi Price Alerts', description: 'Sell when prices peak.', iconName: 'trending-up', category: 'Market' },
    { featureName: 'Pest Risk Alerts', description: 'Preventative outbreak tracking.', iconName: 'shield', category: 'Alerts' }
  ];

  for (const feat of features) {
    await prisma.aiFeature.create({ data: feat });
  }

  // ImpactStats
  const stats = [
    { label: 'Operating States', value: '10', unit: 'States' },
    { label: 'Farmers Served', value: '5M+', unit: 'Farmers' },
    { label: 'Advisory Accuracy', value: '92', unit: '%' },
    { label: 'Yield Improvement', value: '3', unit: 'x' }
  ];

  for (const stat of stats) {
    await prisma.impactStat.create({ data: stat });
  }

  // Testimonials
  const testimonials = [
    { farmerName: 'Sundar S.', village: 'Solapur', state: 'Maharashtra', quote: 'I caught early blight exactly 4 days before it would have destroyed my field. The scan saved my livelihood.', photoUrl: '/photos/farmer1.jpg', rating: 5 },
    { farmerName: 'Pooja Devi', village: 'Karnal', state: 'Haryana', quote: 'Getting Mandi prices directly means intermediaries can no longer trick me.', photoUrl: '/photos/farmer2.jpg', rating: 5 },
    { farmerName: 'Anil Mehta', village: 'Indore', state: 'Madhya Pradesh', quote: 'The weather and soil intelligence alert me only when soil moisture drops below 40%.', photoUrl: '/photos/farmer3.jpg', rating: 5 }
  ];

  for (const test of testimonials) {
    await prisma.testimonial.create({ data: test });
  }

  // Team
  const team = [
    { name: 'Chetan', role: 'Chief Agronomist', bio: '20 years of field research in sustainable practices.', photoUrl: '/chetan.jpg', linkedinUrl: 'https://linkedin.com/in/chetan' },
    { name: 'Satyam Wagaskar', role: 'Head of AI', bio: 'Visionary technologist and agronomy innovator, passionate about driving sustainable agriculture using state-of-the-art AI.', photoUrl: '/satyam-new.jpg', linkedinUrl: 'https://linkedin.com/in/satyam' },
    { name: 'Yash Mohare', role: 'Operations Director', bio: '15 years building rural supply chains.', photoUrl: '/yash-mohare.jpg', linkedinUrl: 'https://linkedin.com/in/yash-mohare' }
  ];

  for (const member of team) {
    await prisma.teamMember.create({ data: member });
  }

  console.log('Seeding completed successfully!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
