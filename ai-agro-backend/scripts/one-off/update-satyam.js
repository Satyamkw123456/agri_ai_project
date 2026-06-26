require('dotenv').config();
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const result = await prisma.teamMember.updateMany({
    where: { name: 'Sneha Patil' },
    data: { 
      name: 'Satyam Wagaskar', 
      bio: 'Visionary technologist and agronomy innovator, passionate about driving sustainable agriculture using state-of-the-art AI.',
      photoUrl: '/satyam-new.jpg' 
    }
  });

  console.log(`Updated team member: ${result.count}`);
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
