/*
  Warnings:

  - You are about to drop the column `propertyId` on the `visitors` table. All the data in the column will be lost.
  - You are about to drop the column `userId` on the `visitors` table. All the data in the column will be lost.

*/
-- DropForeignKey
ALTER TABLE "visitors" DROP CONSTRAINT "visitors_propertyId_fkey";

-- DropForeignKey
ALTER TABLE "visitors" DROP CONSTRAINT "visitors_userId_fkey";

-- AlterTable
ALTER TABLE "visitors" DROP COLUMN "propertyId",
DROP COLUMN "userId";
