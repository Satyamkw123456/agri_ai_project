require('dotenv').config();
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  console.log('Fixing all team member photos...');

  // Get all team members
  const members = await prisma.teamMember.findMany();
  console.log('Current team members:', members.map(m => `${m.id}: ${m.name}`));

  // Update all using real Unsplash photos based on index
  const photoUrlMap = [
    'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=400&q=80', // Male - agronomist
    'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=400&q=80', // Female - AI head
    'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=400&q=80', // Male - operations
  ];

  for (let i = 0; i < members.length; i++) {
    const photo = photoUrlMap[i % photoUrlMap.length];
    await prisma.teamMember.update({
      where: { id: members[i].id },
      data: { photoUrl: photo }
    });
    console.log(`Updated ${members[i].name} -> ${photo}`);
  }

  // Also fix testimonials
  const testimonials = await prisma.testimonial.findMany();
  const testimonialPhotos = [
    'https://images.unsplash.com/photo-1566492031773-4f4e44671857?auto=format&fit=crop&w=200&q=80',
    'https://images.unsplash.com/photo-1531746020798-e6953c6e8e04?auto=format&fit=crop&w=200&q=80',
    'https://images.unsplash.com/photo-1568602471122-7832951cc4c5?auto=format&fit=crop&w=200&q=80',
  ];
  for (let i = 0; i < testimonials.length; i++) {
    const photo = testimonialPhotos[i % testimonialPhotos.length];
    await prisma.testimonial.update({
      where: { id: testimonials[i].id },
      data: { photoUrl: photo }
    });
    console.log(`Updated testimonial ${testimonials[i].farmerName} -> ${photo}`);
  }

  console.log('Done! All photos fixed.');
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
