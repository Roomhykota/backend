/*
  Warnings:

  - You are about to drop the column `createdBy` on the `payment_amounts` table. All the data in the column will be lost.
  - You are about to drop the column `updatedBy` on the `payment_amounts` table. All the data in the column will be lost.

*/
-- DropForeignKey
ALTER TABLE "payment_amounts" DROP CONSTRAINT "payment_amounts_createdBy_fkey";

-- DropForeignKey
ALTER TABLE "payment_amounts" DROP CONSTRAINT "payment_amounts_updatedBy_fkey";

-- AlterTable
ALTER TABLE "payment_amounts" DROP COLUMN "createdBy",
DROP COLUMN "updatedBy";
