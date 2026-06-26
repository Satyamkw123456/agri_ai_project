require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const cron = require('node-cron');
const fetchMandiPrices = require('./src/jobs/fetchMandiPrices');

// Route imports
const apiRoutes = require('./src/routes/api');
const authRoutes = require('./src/routes/auth');
const scanRoutes = require('./src/routes/scan');
const chatRoutes = require('./src/routes/chat');
const weatherRoutes = require('./src/routes/weather');

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
const corsOptions = {
  origin: process.env.FRONTEND_URL || 'http://localhost:3000',
  credentials: true,
};
app.use(cors(corsOptions));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Static file serving for uploaded images
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Routes
app.use('/api', apiRoutes);           // CMS routes (stats, solutions, team, etc.)
app.use('/api/auth', authRoutes);     // Authentication (OTP, JWT, profile)
app.use('/api/scan', scanRoutes);     // Disease detection AI
app.use('/api/chat', chatRoutes);     // AI Crop Doctor chat
app.use('/api/weather', weatherRoutes); // Live weather + spray calculator
app.use('/api/market', require('./src/routes/market')); // Live Mandi prices
app.use('/api/fertilizer', require('./src/routes/fertilizer')); // Fertilizer AI
app.use('/api/pest', require('./src/routes/pest')); // Pest Risk AI
app.use('/api/calendar', require('./src/routes/calendar')); // Crop Calendar AI
app.use('/api/yield', require('./src/routes/yield')); // Yield & Profit Estimator
app.use('/api/scheme', require('./src/routes/scheme')); // Govt Scheme Finder
app.use('/api/admin', require('./src/routes/admin')); // Admin Analytics
app.use('/api/farms', require('./src/routes/farm')); // Farm Mapping

// Health check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    services: {
      auth: '✅',
      scan: '✅',
      chat: '✅',
      weather: '✅',
      farms: '✅',
      ai: {
        claude: process.env.ANTHROPIC_API_KEY ? '✅ configured' : '❌ no key',
        gemini: process.env.GEMINI_API_KEY ? '✅ configured' : '❌ no key',
        openai: process.env.OPENAI_API_KEY ? '✅ configured' : '❌ no key',
      },
    },
  });
});

// Global Error Handler
app.use((err, req, res, next) => {
  console.error('❌ Error:', err.message);
  if (process.env.NODE_ENV !== 'production') {
    console.error(err.stack);
  }
  res.status(err.status || 500).json({
    error: 'Internal Server Error',
    message: err.message,
    ...(process.env.NODE_ENV !== 'production' && { stack: err.stack }),
  });
});


// ============================================
// BACKGROUND JOBS
// ============================================
// Schedule market price fetch every 4 hours
cron.schedule('0 */4 * * *', fetchMandiPrices);
// Initial fetch on server startup
setTimeout(fetchMandiPrices, 5000); // 5 seconds after boot

app.listen(PORT, () => {
  console.log(`\n🚀 Satyam Agro Backend v2.0`);
  console.log(`📡 API:     http://localhost:${PORT}/api`);
  console.log(`🔐 Auth:    http://localhost:${PORT}/api/auth`);
  console.log(`🔬 Scan:    http://localhost:${PORT}/api/scan`);
  console.log(`💬 Chat:    http://localhost:${PORT}/api/chat`);
  console.log(`🌦️  Weather: http://localhost:${PORT}/api/weather`);
  console.log(`📈 Market:  http://localhost:${PORT}/api/market`);
  console.log(`❤️  Health:  http://localhost:${PORT}/api/health\n`);
});
