-- DropForeignKey
ALTER TABLE "payments" DROP CONSTRAINT "payments_paymentReceiptId_fkey";

-- AlterTable
ALTER TABLE "payments" ALTER COLUMN "paymentReceiptId" DROP NOT NULL;

-- AddForeignKey
ALTER TABLE "payments" ADD CONSTRAINT "payments_paymentReceiptId_fkey" FOREIGN KEY ("paymentReceiptId") REFERENCES "pictures"("id") ON DELETE SET NULL ON UPDATE CASCADE;
