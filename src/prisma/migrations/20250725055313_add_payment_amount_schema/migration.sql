-- CreateEnum
CREATE TYPE "PaymentAmountType" AS ENUM ('INITIAL_BOOKING_AMOUNT', 'MONTHLY_RENT_AMOUNT', 'DEPOSIT_AMOUNT', 'SECURITY_DEPOSIT_AMOUNT', 'OTHER_AMOUNT');

-- CreateTable
CREATE TABLE "payment_amounts" (
    "id" TEXT NOT NULL,
    "amount" DOUBLE PRECISION NOT NULL,
    "type" "PaymentAmountType" NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "createdBy" TEXT NOT NULL,
    "updatedBy" TEXT NOT NULL,

    CONSTRAINT "payment_amounts_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "payment_amounts_type_key" ON "payment_amounts"("type");

-- AddForeignKey
ALTER TABLE "payment_amounts" ADD CONSTRAINT "payment_amounts_createdBy_fkey" FOREIGN KEY ("createdBy") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payment_amounts" ADD CONSTRAINT "payment_amounts_updatedBy_fkey" FOREIGN KEY ("updatedBy") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
