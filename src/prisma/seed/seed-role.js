import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

// Define permissions and roles directly in this file
export const permissionsList = {
  amenity: ['amenity.create', 'amenity.read'], // 1
  chat: ['chat.create', 'chat.read'], // 2
  enquiry: ['enquiry.read'], // 3
  location: ['location.create', 'location.read', 'location.update'], // 4
  maintenance: ['maintenance.read', 'maintenance.update', 'maintenance.delete'], // 5
  payment: ['payment.create', 'payment.read', 'payment.update', 'payment.delete', 'transaction.read'], // 6
  property: ['property.create', 'property.read', 'property.update', 'property.delete'], // 7
  property_owner: ['property-owner.read', 'property-owner.update', 'property-owner.delete'], // 8
  quote_request: ['quote-request.read', 'quote-request.update'], // 9
  role: ['role.create', 'role.read', 'role.update', 'role.delete', 'role.assign'], // 10
  room: ['room.create', 'room.read', 'room.update', 'room.delete'], // 11
  team: ['team.create', 'team.read', 'team.update', 'team.delete'], // 12
  tenant_room: ['tenant-room.create', 'tenant-room.read', 'tenant-room.update'], // 13
  tenant: ['tenant.read', 'tenant.update'], // 14
  visitor: ['visitor.read'], // 15
  payment_amount: ['payment-amount.create', 'payment-amount.read', 'payment-amount.update', 'payment-amount.delete'], // 16
  settings: ['settings.read'], // 17
  review: ['review.create', 'review.read', 'review.update', 'review.delete'], // 18
  collection: ['collection.create', 'collection.read', 'collection.update', 'collection.delete'], // 19
};

const rolePermissions = {
  SUPER_ADMIN: Object.values(permissionsList).flat(),
  PROPERTY_OWNER: [
    ...permissionsList.payment,
    ...permissionsList.room,
    ...permissionsList.tenant_room,
    ...permissionsList.chat,
    'property.read',
    'property.update',
    'tenant.read',
    'quote-request.read',
    'quote-request.update',
    'location.read',
    'review.read',
    'amenity.read',
  ],
  CITY_MANAGER: [
    ...permissionsList.property,
    'tenant.read',
    'room.read',
    'location.read',
    'review.read',
    'amenity.read',
    'property-owner.read',
    'property-owner.update',
    'property-owner.delete',
  ],
  AREA_MANAGER: [
    ...permissionsList.property,
    'tenant.read',
    'room.read',
    'location.read',
    'review.read',
    'amenity.read',
    'property-owner.read',
    'property-owner.update',
    'property-owner.delete',
  ],
  TENANT: [...permissionsList.chat, 'tenant.read', ...permissionsList.review, 'tenant-room.read'],
};

async function main() {
  console.log('🌱 Seeding roles...');

  // Create roles with their permissions as string array
  for (const [roleName, permissions] of Object.entries(rolePermissions)) {
    console.log(`Creating/updating ${roleName} role...`);

    // Create or update role with permissions as string array
    const role = await prisma.role.upsert({
      where: { name: roleName },
      update: {
        description: `Role for ${roleName.toLowerCase().replace(/_/g, ' ')}`,
        permissions: permissions, // Direct array of permission names
      },
      create: {
        name: roleName,
        description: `Role for ${roleName.toLowerCase().replace(/_/g, ' ')}`,
        permissions: permissions, // Direct array of permission names
      },
    });

    console.log(`✅ Role "${roleName}" created/updated with ${permissions.length} permissions`);
  }

  console.log('🌱 Roles seeded successfully');
}

main()
  .catch((e) => {
    console.error(e);
    console.log('Error seeding roles:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
