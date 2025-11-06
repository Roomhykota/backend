/*
  Warnings:

  - You are about to drop the column `address` on the `enquiries` table. All the data in the column will be lost.
  - You are about to drop the column `name` on the `enquiries` table. All the data in the column will be lost.
  - Added the required column `fullName` to the `enquiries` table without a default value. This is not possible if the table is not empty.
  - Added the required column `query` to the `enquiries` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "enquiries" DROP COLUMN "address",
DROP COLUMN "name",
ADD COLUMN     "fullName" TEXT,
ADD COLUMN     "query" TEXT;

-- Update existing records with default values
UPDATE "enquiries" SET "fullName" = 'Unknown' WHERE "fullName" IS NULL;
UPDATE "enquiries" SET "query" = 'No query provided' WHERE "query" IS NULL;

-- Make columns NOT NULL after updating existing records
ALTER TABLE "enquiries" ALTER COLUMN "fullName" SET NOT NULL;
ALTER TABLE "enquiries" ALTER COLUMN "query" SET NOT NULL;
