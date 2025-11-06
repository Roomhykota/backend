-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "TxnType" ADD VALUE 'MONTHLY_RENT';
ALTER TYPE "TxnType" ADD VALUE 'DEPOSIT';
ALTER TYPE "TxnType" ADD VALUE 'SECURITY_DEPOSIT';
ALTER TYPE "TxnType" ADD VALUE 'OTHER';
ALTER TYPE "TxnType" ADD VALUE 'MONTHLY_RENT_REFUND';
ALTER TYPE "TxnType" ADD VALUE 'DEPOSIT_REFUND';
ALTER TYPE "TxnType" ADD VALUE 'SECURITY_DEPOSIT_REFUND';
ALTER TYPE "TxnType" ADD VALUE 'OTHER_REFUND';

-- AlterTable
ALTER TABLE "TransactionMapping" ADD COLUMN     "propertyId" TEXT NOT NULL DEFAULT '';
