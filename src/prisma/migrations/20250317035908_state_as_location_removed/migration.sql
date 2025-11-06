/*
  Warnings:

  - You are about to drop the column `stateId` on the `users` table. All the data in the column will be lost.

*/
-- DropForeignKey
ALTER TABLE "users" DROP CONSTRAINT "users_stateId_fkey";

-- AlterTable
ALTER TABLE "users" DROP COLUMN "stateId",
ADD COLUMN     "state" TEXT;
