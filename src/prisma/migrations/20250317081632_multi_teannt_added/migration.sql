/*
  Warnings:

  - You are about to drop the column `currentTenantId` on the `Room` table. All the data in the column will be lost.
  - You are about to drop the column `userId` on the `Room` table. All the data in the column will be lost.

*/
-- DropForeignKey
ALTER TABLE "Room" DROP CONSTRAINT "Room_currentTenantId_fkey";

-- DropForeignKey
ALTER TABLE "Room" DROP CONSTRAINT "Room_userId_fkey";

-- DropIndex
DROP INDEX "Room_currentTenantId_key";

-- AlterTable
ALTER TABLE "Room" DROP COLUMN "currentTenantId",
DROP COLUMN "userId";

-- CreateTable
CREATE TABLE "_RoomTenants" (
    "A" TEXT NOT NULL,
    "B" TEXT NOT NULL,

    CONSTRAINT "_RoomTenants_AB_pkey" PRIMARY KEY ("A","B")
);

-- CreateIndex
CREATE INDEX "_RoomTenants_B_index" ON "_RoomTenants"("B");

-- AddForeignKey
ALTER TABLE "_RoomTenants" ADD CONSTRAINT "_RoomTenants_A_fkey" FOREIGN KEY ("A") REFERENCES "Room"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_RoomTenants" ADD CONSTRAINT "_RoomTenants_B_fkey" FOREIGN KEY ("B") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
