-- AlterTable
ALTER TABLE "TransactionMapping" ADD COLUMN     "quoteRequestId" TEXT;

-- AlterTable
ALTER TABLE "password_reset_tokens" ALTER COLUMN "expiresAt" SET DEFAULT (now() + '15 minutes'::interval);
