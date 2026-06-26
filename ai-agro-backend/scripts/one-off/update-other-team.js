require('dotenv').config();
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  await prisma.teamMember.updateMany({
    where: { name: 'Dr. Arvind Rao' },
    data: { 
      name: 'Chetan', 
      photoUrl: '/chetan.jpg',
      linkedinUrl: 'https://linkedin.com/in/chetan'
    }
  });

  await prisma.teamMember.updateMany({
    where: { name: 'Vikram Singh' },
    data: { 
      name: 'Yash Mohare', 
      photoUrl: '/yash-mohare.jpg',
      linkedinUrl: 'https://linkedin.com/in/yash-mohare'
    }
  });

  console.log('Updated the other team members!');
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
