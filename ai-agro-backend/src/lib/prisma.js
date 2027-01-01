const { PrismaClient } = require('@prisma/client');

const globalForPrisma = globalThis;

function getPrisma() {
  if (!globalForPrisma.__agroPrismaClient) {
    globalForPrisma.__agroPrismaClient = new PrismaClient({
      log: process.env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
    });
  }
  return globalForPrisma.__agroPrismaClient;
}

async function disconnectPrisma() {
  if (globalForPrisma.__agroPrismaClient) {
    await globalForPrisma.__agroPrismaClient.$disconnect();
    globalForPrisma.__agroPrismaClient = null;
  }
}

module.exports = {
  prisma: new Proxy(
    {},
    {
      get(_target, prop) {
        const client = getPrisma();
        const value = client[prop];
        return typeof value === 'function' ? value.bind(client) : value;
      },
    }
  ),
  getPrisma,
  disconnectPrisma,
};
