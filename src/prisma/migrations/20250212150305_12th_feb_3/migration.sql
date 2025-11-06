/*
  Warnings:

  - You are about to drop the `_OwnerProperties` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE "_OwnerProperties" DROP CONSTRAINT "_OwnerProperties_A_fkey";

-- DropForeignKey
ALTER TABLE "_OwnerProperties" DROP CONSTRAINT "_OwnerProperties_B_fkey";

-- DropTable
DROP TABLE "_OwnerProperties";

-- AddForeignKey
ALTER TABLE "properties" ADD CONSTRAINT "properties_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
