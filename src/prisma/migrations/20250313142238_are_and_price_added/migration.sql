-- AlterTable
ALTER TABLE "properties" ALTER COLUMN "area" DROP NOT NULL,
ALTER COLUMN "pricePerWithDiscount" DROP NOT NULL,
ALTER COLUMN "pricePerWithoutDiscount" DROP NOT NULL;
