-- CreateEnum
CREATE TYPE "CollectionCategory" AS ENUM ('GENERAL', 'CITY');

-- AlterTable
ALTER TABLE "collections" ADD COLUMN     "category" "CollectionCategory" NOT NULL DEFAULT 'GENERAL',
ADD COLUMN     "order" INTEGER NOT NULL DEFAULT 0;
