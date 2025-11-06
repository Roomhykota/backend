import { amenitiesList } from './data/amenitiesData.js';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding amenities...');
  // Get existing amenities from the database
  const existingAmenities = await prisma.amenity.findMany({
    where: {
      name: { in: amenitiesList.map((amenity) => amenity.name) },
    },
    select: { name: true },
  });

  const existingAmenityNames = existingAmenities.map((amenity) => amenity.name);

  // Filter out amenities that already exist
  const newAmenities = amenitiesList.filter((amenity) => !existingAmenityNames.includes(amenity.name));

  if (newAmenities.length > 0) {
    // Create only the missing amenities
    await prisma.amenity.createMany({
      data: newAmenities,
    });
    console.log(
      'New amenities added:',
      newAmenities.map((a) => a.name),
    );
  } else {
    console.log('All amenities already exist.');
  }

  console.log('🌱 Amenity seed data created successfully');
}

main()
  .catch((e) => {
    console.error(e);
    console.log('Error seeding amenities:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
