import cron from 'node-cron';
import prisma from '../utils/database/connect.js';
import { sendEmail } from '../utils/Email/email.js';
import { rentReminderEmail } from '../templates/rentReminderEmail.js';

/**
 * Finds all active room tenants and sends them a monthly rent reminder email.
 */
export async function sendTenantReminders() {
  try {
    console.log('🚀 Starting rent reminder job...');
    
    // Find all RoomTenants with status ACTIVE, include tenant's email
    const activeRoomTenants = await prisma.roomTenants.findMany({
      where: { status: 'ACTIVE' },
      include: {
        tenant: {
          select: {
            email: true,
            firstName: true,
            lastName: true,
          },
        },
      },
    });

    console.log(`📊 Found ${activeRoomTenants.length} active room tenants`);

    if (activeRoomTenants.length === 0) {
      console.log('ℹ️ No active tenants found. Skipping reminder job.');
      return;
    }

    // Placeholder values for dueDate and amount
    const today = new Date();
    const dueDate = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-05`;

    let successCount = 0;
    let failureCount = 0;

    for (const rt of activeRoomTenants) {
      if (rt.tenant && rt.tenant.email) {
        try {
          const emailHtml = rentReminderEmail({
            firstName: rt.tenant.firstName,
            lastName: rt.tenant.lastName,
            dueDate,
            amount: rt.rentAmount || 'N/A',
          });
          
          await sendEmail(rt.tenant.email, 'Rent Payment Reminder', emailHtml);
          console.log(`✅ Rent reminder sent to ${rt.tenant.email}`);
          successCount++;
        } catch (err) {
          console.error(`❌ Failed to send rent reminder to ${rt.tenant.email}:`, err.message);
          failureCount++;
        }
      } else {
        console.warn(`⚠️ Skipping tenant without email: ${rt.tenant?.firstName || 'Unknown'}`);
        failureCount++;
      }
    }
    
    console.log(`\n📈 Rent Reminder Summary:`);
    console.log(`✅ Successful: ${successCount}`);
    console.log(`❌ Failed: ${failureCount}`);
    console.log(`📊 Total processed: ${activeRoomTenants.length}`);
    
  } catch (err) {
    console.error('💥 Critical error in sendTenantReminders:', err);
  }
}

// TEMPORARILY DISABLED: Uncomment after email configuration is set up
// Schedule the job to run every 10 seconds for testing
export function scheduleTenantReminders() {
  // cron.schedule('*/10 * * * * *', async () => {
    cron.schedule('0 9 1 * *', async () => {
    console.log('\n🕘 Rent reminder cron job triggered');
    try {
      await sendTenantReminders();
      console.log('✅ Rent reminder job completed');
    } catch (error) {
      console.error('💥 Rent reminder job failed:', error);
    }
  });
  
  // console.log('⏰ Rent reminder cron job is TEMPORARILY DISABLED - configure email first');
  // console.log('📧 See email-setup-guide.md for configuration instructions');
}
