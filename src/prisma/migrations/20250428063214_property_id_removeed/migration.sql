/*
  Warnings:

  - You are about to drop the column `propertyId` on the `transactions` table. All the data in the column will be lost.

*/
-- DropForeignKey
ALTER TABLE "transactions" DROP CONSTRAINT "transactions_propertyId_fkey";

-- AlterTable
ALTER TABLE "transactions" DROP COLUMN "propertyId";
