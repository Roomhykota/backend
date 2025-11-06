-- AlterTable
ALTER TABLE "notifications" ADD COLUMN     "dealDone" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "password_reset_tokens" ALTER COLUMN "expiresAt" SET DEFAULT (now() + '15 minutes'::interval);

-- AlterTable
ALTER TABLE "quote_requests" ADD COLUMN     "dealDone" BOOLEAN NOT NULL DEFAULT false;
