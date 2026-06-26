const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
prisma.solution.findMany().then(console.log).finally(() => prisma.$disconnect());
