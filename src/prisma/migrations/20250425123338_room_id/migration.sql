/*
  Warnings:

  - Made the column `roomId` on table `TransactionMapping` required. This step will fail if there are existing NULL values in that column.

*/
-- AlterTable
ALTER TABLE "TransactionMapping" ALTER COLUMN "roomId" SET NOT NULL;
