-- AlterTable
ALTER TABLE "Location" ADD COLUMN     "image2Id" TEXT;

-- AddForeignKey
ALTER TABLE "Location" ADD CONSTRAINT "Location_image2Id_fkey" FOREIGN KEY ("image2Id") REFERENCES "pictures"("id") ON DELETE SET NULL ON UPDATE CASCADE;
