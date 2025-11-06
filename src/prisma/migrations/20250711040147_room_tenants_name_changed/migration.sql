/*
  Warnings:

  - You are about to drop the `TenantsInRoom` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE "TenantsInRoom" DROP CONSTRAINT "TenantsInRoom_propertyId_fkey";

-- DropForeignKey
ALTER TABLE "TenantsInRoom" DROP CONSTRAINT "TenantsInRoom_roomId_fkey";

-- DropForeignKey
ALTER TABLE "TenantsInRoom" DROP CONSTRAINT "TenantsInRoom_tenantId_fkey";

-- DropTable
DROP TABLE "TenantsInRoom";

-- CreateTable
CREATE TABLE "RoomTenants" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "roomId" TEXT NOT NULL,
    "propertyId" TEXT NOT NULL,
    "startDate" TIMESTAMP(3) NOT NULL,
    "endDate" TIMESTAMP(3),
    "status" "OccupancyStatus" NOT NULL DEFAULT 'ACTIVE',
    "rentAmount" DOUBLE PRECISION NOT NULL,
    "depositAmount" DOUBLE PRECISION NOT NULL,
    "checkInNotes" TEXT,
    "checkOutNotes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "RoomTenants_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "RoomTenants" ADD CONSTRAINT "RoomTenants_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RoomTenants" ADD CONSTRAINT "RoomTenants_roomId_fkey" FOREIGN KEY ("roomId") REFERENCES "Room"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RoomTenants" ADD CONSTRAINT "RoomTenants_propertyId_fkey" FOREIGN KEY ("propertyId") REFERENCES "properties"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
