/*
  Warnings:

  - You are about to drop the column `category` on the `pictures` table. All the data in the column will be lost.
  - You are about to drop the `Documents` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE "Documents" DROP CONSTRAINT "Documents_documentId_fkey";

-- DropForeignKey
ALTER TABLE "Documents" DROP CONSTRAINT "Documents_userId_fkey";

-- AlterTable
ALTER TABLE "pictures" DROP COLUMN "category";

-- AlterTable
ALTER TABLE "users" ADD COLUMN     "adharCardId" TEXT,
ADD COLUMN     "panCardId" TEXT;

-- DropTable
DROP TABLE "Documents";

-- AddForeignKey
ALTER TABLE "users" ADD CONSTRAINT "users_panCardId_fkey" FOREIGN KEY ("panCardId") REFERENCES "pictures"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "users" ADD CONSTRAINT "users_adharCardId_fkey" FOREIGN KEY ("adharCardId") REFERENCES "pictures"("id") ON DELETE SET NULL ON UPDATE CASCADE;
