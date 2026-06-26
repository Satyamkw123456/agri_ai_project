require('dotenv').config();
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  console.log('Updating team member photos...');

  // Update with real Unsplash photos
  await prisma.teamMember.updateMany({
    where: { name: 'Chetan' },
    data: { photoUrl: '/chetan.jpg' }
  });

  await prisma.teamMember.updateMany({
    where: { name: 'Satyam Wagaskar' },
    data: { photoUrl: '/satyam-new.jpg' }
  });

  await prisma.teamMember.updateMany({
    where: { name: 'Yash Mohare' },
    data: { photoUrl: '/yash-mohare.jpg' }
  });

  // Also update testimonial photos
  await prisma.testimonial.updateMany({
    where: { farmerName: 'Sundar S.' },
    data: { photoUrl: 'https://images.unsplash.com/photo-1566492031773-4f4e44671857?auto=format&fit=crop&w=200&q=80' }
  });
  await prisma.testimonial.updateMany({
    where: { farmerName: 'Pooja Devi' },
    data: { photoUrl: 'https://images.unsplash.com/photo-1531746020798-e6953c6e8e04?auto=format&fit=crop&w=200&q=80' }
  });
  await prisma.testimonial.updateMany({
    where: { farmerName: 'Anil Mehta' },
    data: { photoUrl: 'https://images.unsplash.com/photo-1568602471122-7832951cc4c5?auto=format&fit=crop&w=200&q=80' }
  });

  console.log('Done! All photos updated to working URLs.');
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
