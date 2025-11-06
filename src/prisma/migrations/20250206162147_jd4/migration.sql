/*
  Warnings:

  - You are about to drop the column `userId` on the `user_refresh_tokens` table. All the data in the column will be lost.

*/
-- DropForeignKey
ALTER TABLE "user_refresh_tokens" DROP CONSTRAINT "user_refresh_tokens_userId_fkey";

-- AlterTable
ALTER TABLE "user_refresh_tokens" DROP COLUMN "userId",
ADD COLUMN     "adminTeamId" TEXT;

-- AddForeignKey
ALTER TABLE "user_refresh_tokens" ADD CONSTRAINT "user_refresh_tokens_adminTeamId_fkey" FOREIGN KEY ("adminTeamId") REFERENCES "admin_teams"("id") ON DELETE SET NULL ON UPDATE CASCADE;
