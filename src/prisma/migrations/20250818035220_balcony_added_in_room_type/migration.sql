-- AlterEnum
ALTER TYPE "RoomType" ADD VALUE 'BALCONY';

-- AlterTable
ALTER TABLE "password_reset_tokens" ALTER COLUMN "expiresAt" SET DEFAULT (now() + '15 minutes'::interval);
