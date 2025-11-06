-- AlterTable
ALTER TABLE "Location" ADD COLUMN     "imageId" TEXT,
ADD COLUMN     "showInHome" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "slug" TEXT;

-- AddForeignKey
ALTER TABLE "Location" ADD CONSTRAINT "Location_imageId_fkey" FOREIGN KEY ("imageId") REFERENCES "pictures"("id") ON DELETE SET NULL ON UPDATE CASCADE;
