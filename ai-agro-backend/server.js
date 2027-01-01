require('dotenv').config();
const cron = require('node-cron');
const { getConfig } = require('./src/config/env');
const { createApp } = require('./src/app');
const { disconnectPrisma } = require('./src/lib/prisma');
const fetchMandiPrices = require('./src/jobs/fetchMandiPrices');

const config = getConfig();
const app = createApp();

let cronTask = null;
let bootTimer = null;

if (config.enableCron) {
  cronTask = cron.schedule('0 */4 * * *', () => {
    fetchMandiPrices().catch((err) => console.error('Cron fetch error:', err.message));
  });
  bootTimer = setTimeout(() => {
    fetchMandiPrices().catch((err) => console.error('Boot fetch error:', err.message));
  }, 5000);
  console.log('⏱️  Background mandi price cron enabled (ENABLE_CRON=true).');
} else {
  console.log('ℹ️  Background cron disabled in API process (run worker.js or set ENABLE_CRON=true).');
}

const server = app.listen(config.port, '0.0.0.0', () => {
  console.log(`\n🚀 Satyam Agro Backend v2.1 (${config.nodeEnv})`);
  console.log(`📡 API:     http://localhost:${config.port}/api`);
  console.log(`❤️  Health:  http://localhost:${config.port}/api/health`);
  console.log(`🟢 Ready:   http://localhost:${config.port}/api/ready`);
  console.log(`🗄️  Storage: ${config.storage.driver}\n`);
});

async function shutdown(signal) {
  console.log(`\n🛑 Received ${signal}. Shutting down gracefully...`);
  if (bootTimer) clearTimeout(bootTimer);
  if (cronTask) cronTask.stop();
  server.close(async () => {
    await disconnectPrisma();
    console.log('✅ Clean shutdown complete.');
    process.exit(0);
  });
  // Force exit after 10s
  setTimeout(() => process.exit(1), 10000).unref();
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
