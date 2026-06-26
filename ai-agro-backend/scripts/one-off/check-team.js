const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
async function main() {
  const team = await prisma.teamMember.findMany();
  console.log(team);
}
main().finally(() => prisma.$disconnect());
