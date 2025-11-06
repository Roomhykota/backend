import { PrismaClient, PaymentAmountType } from '@prisma/client';

const prisma = new PrismaClient();

/**
 * Seed only the INITIAL_BOOKING_AMOUNT payment amount with value 500.
 * This function creates the initial booking amount configuration if it does not exist.
 */
async function seedPaymentAmounts() {
  try {
    console.log('🌱 Seeding INITIAL_BOOKING_AMOUNT payment amount...');

    // Get a super admin user for creating payment amounts
    const superAdmin = await prisma.user.findFirst({
      where: {
        role: {
          name: 'SUPER_ADMIN'
        }
      }
    });

    if (!superAdmin) {
      console.log('⚠️  No super admin user found. Please create a super admin user first.');
      return;
    }

    // Only seed INITIAL_BOOKING_AMOUNT with 500
    const type = PaymentAmountType.INITIAL_BOOKING_AMOUNT;
    const amount = 500;

    // Check if payment amount already exists
    const existing = await prisma.paymentAmount.findUnique({
      where: { type }
    });

    if (!existing) {
      await prisma.paymentAmount.create({
        data: {
          amount,
          type,
          isActive: true,
        }
      });
      console.log(`✅ Created payment amount for ${type}: ₹${amount}`);
    } else {
      console.log(`⏭️  Payment amount for ${type} already exists`);
    }

    console.log('✅ Payment amount seeding completed!');
  } catch (error) {
    console.error('❌ Error seeding payment amount:', error);
    throw error;
  }
}

// Run the seed function if this file is executed directly
if (import.meta.url === `file://${process.argv[1]}`) {
  seedPaymentAmounts()
    .then(async () => {
      await prisma.$disconnect();
    })
    .catch(async (e) => {
      console.error(e);
      await prisma.$disconnect();
      process.exit(1);
    });
}

export { seedPaymentAmounts };