/**
 * Standalone Background Worker Microservice
 * Runs scheduled Mandi price syncs independently from horizontal API replicas.
 */
require('dotenv').config();
const cron = require('node-cron');
const fetchMandiPrices = require('./src/jobs/fetchMandiPrices');
const { disconnectPrisma } = require('./src/lib/prisma');

console.log('🛠️  Satyam Agro Worker started (Agmarknet sync every 4 hours).');

// Run immediately on boot
fetchMandiPrices().catch((err) => console.error('Initial worker sync failed:', err.message));

const task = cron.schedule('0 */4 * * *', () => {
  fetchMandiPrices().catch((err) => console.error('Scheduled worker sync failed:', err.message));
});

async function shutdown(signal) {
  console.log(`🛑 Worker received ${signal}. Stopping...`);
  task.stop();
  await disconnectPrisma();
  process.exit(0);
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
