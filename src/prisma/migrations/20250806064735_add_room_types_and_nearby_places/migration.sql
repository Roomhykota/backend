/*
  Warnings:

  - You are about to drop the column `balconyRent` on the `properties` table. All the data in the column will be lost.
  - You are about to drop the column `doubleBedRent` on the `properties` table. All the data in the column will be lost.
  - You are about to drop the column `singleBedRent` on the `properties` table. All the data in the column will be lost.
  - The `propertyRoomTypes` column on the `properties` table would be dropped and recreated. This will lead to data loss if there is data in the column.

*/
-- CreateEnum
CREATE TYPE "PropertyRoomType" AS ENUM ('SINGLE_BED', 'DOUBLE_BED', 'BALCONY');

-- AlterTable
ALTER TABLE "properties" DROP COLUMN "balconyRent",
DROP COLUMN "doubleBedRent",
DROP COLUMN "singleBedRent",
ADD COLUMN     "balconyRentWithDiscount" DOUBLE PRECISION DEFAULT 0,
ADD COLUMN     "balconyRentWithoutDiscount" DOUBLE PRECISION DEFAULT 0,
ADD COLUMN     "doubleBedRentWithDiscount" DOUBLE PRECISION DEFAULT 0,
ADD COLUMN     "doubleBedRentWithoutDiscount" DOUBLE PRECISION DEFAULT 0,
ADD COLUMN     "singleBedRentWithDiscount" DOUBLE PRECISION DEFAULT 0,
ADD COLUMN     "singleBedRentWithoutDiscount" DOUBLE PRECISION DEFAULT 0,
DROP COLUMN "propertyRoomTypes",
ADD COLUMN     "propertyRoomTypes" "PropertyRoomType"[];

-- CreateTable
CREATE TABLE "nearby_places" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "distance" DOUBLE PRECISION NOT NULL,
    "unit" TEXT NOT NULL,
    "propertyId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "nearby_places_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "property_room_type_images" (
    "id" TEXT NOT NULL,
    "propertyId" TEXT NOT NULL,
    "roomType" "PropertyRoomType" NOT NULL,
    "pictureId" TEXT NOT NULL,
    "isThumbnail" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "property_room_type_images_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "property_room_type_images_propertyId_roomType_pictureId_key" ON "property_room_type_images"("propertyId", "roomType", "pictureId");

-- AddForeignKey
ALTER TABLE "nearby_places" ADD CONSTRAINT "nearby_places_propertyId_fkey" FOREIGN KEY ("propertyId") REFERENCES "properties"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "property_room_type_images" ADD CONSTRAINT "property_room_type_images_propertyId_fkey" FOREIGN KEY ("propertyId") REFERENCES "properties"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "property_room_type_images" ADD CONSTRAINT "property_room_type_images_pictureId_fkey" FOREIGN KEY ("pictureId") REFERENCES "pictures"("id") ON DELETE CASCADE ON UPDATE CASCADE;
