import bcrypt from "bcrypt";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  console.log("🌱 Seeding super admin user...");

  // Create super admin user
  const superAdminEmail = "super_admin@gmail.com";
  const superAdminRole = await prisma.role.findUnique({
    where: { name: "SUPER_ADMIN" },
  });

  if (!superAdminRole) {
    throw new Error("SUPER_ADMIN role not found");
  }

  const userImage = await prisma.picture.create({
    data: {
      secureUrl: "https://i.pravatar.cc/150?u=rahil-ansari",
    },
  });

  await prisma.user.upsert({
    where: { email: superAdminEmail },
    update: {},
    create: {
      firstName: "Super",
      lastName: "Admin",
      email: superAdminEmail,
      phone: "9983005030",
      password: await bcrypt.hash("5dfdcs@324df", 10),
      imageId: userImage.id,
      isVerified: true,
      roleId: superAdminRole.id,
    },
  });

  console.log("🌱 Super admin user seeded successfully");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });