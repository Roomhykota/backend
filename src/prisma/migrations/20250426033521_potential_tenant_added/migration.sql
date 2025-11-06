-- AlterTable
ALTER TABLE "users" ADD COLUMN     "potentialTenantId" TEXT;

-- AddForeignKey
ALTER TABLE "users" ADD CONSTRAINT "users_potentialTenantId_fkey" FOREIGN KEY ("potentialTenantId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
