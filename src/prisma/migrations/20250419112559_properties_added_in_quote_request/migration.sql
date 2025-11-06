-- AlterTable
ALTER TABLE "properties" ADD COLUMN     "quoteRequestId" TEXT;

-- AddForeignKey
ALTER TABLE "properties" ADD CONSTRAINT "properties_quoteRequestId_fkey" FOREIGN KEY ("quoteRequestId") REFERENCES "quote_requests"("id") ON DELETE SET NULL ON UPDATE CASCADE;
