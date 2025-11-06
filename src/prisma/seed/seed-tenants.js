import bcrypt from 'bcrypt';
import { indianNames } from './data/indianNames.js';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding tenants...');
  // First, get the TENANT role
  const tenantRole = await prisma.role.findFirst({
    where: {
      name: 'TENANT',
    },
  });

  if (!tenantRole) {
    throw new Error('Tenant role not found');
  }

  // Generate 50 tenants
  const tenants = [];
  const hashedPassword = await bcrypt.hash('12345678', 10);

  for (let i = 0; i < indianNames.length; i++) {
    tenants.push({
      firstName: indianNames[i].firstName,
      lastName: indianNames[i].lastName,
      email: indianNames[i].email,
      phone: `+91${Math.floor(Math.random() * 9000000000) + 1000000000}`,
      password: hashedPassword,
      roleId: tenantRole.id,
      status: 'ACTIVE',
      isVerified: true,
      gender: ['MALE', 'FEMALE', 'OTHER'][Math.floor(Math.random() * 3)],
      dateOfBirth: new Date(1990 + Math.floor(Math.random() * 20), Math.floor(Math.random() * 12), Math.floor(Math.random() * 28)),
      address: `Address ${i}, City`,
      emergencyContactName: `Emergency Contact ${i}`,
      emergencyContactPhone: `+91${Math.floor(Math.random() * 9000000000) + 1000000000}`,
      emergencyContactRelationship: ['Parent', 'Sibling', 'Spouse'][Math.floor(Math.random() * 3)],
      permanentAddress: `Permanent Address ${i}, City`,
      profession: ['Engineer', 'Doctor', 'Teacher', 'Student', 'Business'][Math.floor(Math.random() * 5)],
      stayDuration: ['6 months', '1 year', '2 years'][Math.floor(Math.random() * 3)],
      roomPreference: ['Single', 'Double', 'Triple'][Math.floor(Math.random() * 3)],
      specialRequirements: Math.random() > 0.7 ? 'Some special requirements' : null,
    });
  }

  // Insert all tenants
  const createdTenants = await prisma.user.createMany({
    data: tenants,
    skipDuplicates: true,
  });

  console.log(`🌱 Successfully created ${createdTenants.count} tenants`);
}

main()
  .catch((e) => {
    console.error(e);
    console.log('Error creating tenants:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
