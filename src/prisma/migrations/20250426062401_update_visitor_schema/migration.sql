-- AlterTable
ALTER TABLE "visitors" ADD COLUMN     "getUpdateOnWhatsapp" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "termsAccepted" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "visitorContact" TEXT,
ADD COLUMN     "visitorName" TEXT;
