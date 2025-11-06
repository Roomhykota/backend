/*
  Warnings:

  - You are about to drop the column `icon` on the `amenities` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "amenities" DROP COLUMN "icon",
ADD COLUMN     "provider" TEXT,
ADD COLUMN     "value" TEXT;
