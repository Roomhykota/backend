-- CreateEnum
CREATE TYPE "CollectionStatus" AS ENUM ('ACTIVE', 'DRAFT', 'ARCHIVED');

-- AlterTable
ALTER TABLE "collections" ADD COLUMN     "status" "CollectionStatus" NOT NULL DEFAULT 'DRAFT';
