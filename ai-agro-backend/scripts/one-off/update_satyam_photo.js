require('dotenv').config();
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  console.log('Updating Satyam photo...');

  await prisma.teamMember.updateMany({
    where: { name: 'Satyam Wagaskar' },
    data: { photoUrl: '/satyam-new.jpg' }
  });

  console.log('Done!');
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
