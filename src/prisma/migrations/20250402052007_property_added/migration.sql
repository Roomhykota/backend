-- AlterTable
ALTER TABLE "visitors" ADD COLUMN     "propertyId" TEXT;

-- AddForeignKey
ALTER TABLE "visitors" ADD CONSTRAINT "visitors_propertyId_fkey" FOREIGN KEY ("propertyId") REFERENCES "properties"("id") ON DELETE SET NULL ON UPDATE CASCADE;
