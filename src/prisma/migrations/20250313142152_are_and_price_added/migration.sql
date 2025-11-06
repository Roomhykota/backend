/*
  Warnings:

  - Added the required column `area` to the `properties` table without a default value. This is not possible if the table is not empty.
  - Added the required column `pricePerWithDiscount` to the `properties` table without a default value. This is not possible if the table is not empty.
  - Added the required column `pricePerWithoutDiscount` to the `properties` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "properties" ADD COLUMN "area" TEXT NOT NULL,
ADD COLUMN "pricePerWithDiscount" DOUBLE PRECISION NOT NULL,
ADD COLUMN "pricePerWithoutDiscount" DOUBLE PRECISION NOT NULL;
