-- CreateEnum
CREATE TYPE "RentMonth" AS ENUM ('JANUARY', 'FEBRUARY', 'MARCH', 'APRIL', 'MAY', 'JUNE', 'JULY', 'AUGUST', 'SEPTEMBER', 'OCTOBER', 'NOVEMBER', 'DECEMBER');

-- CreateEnum
CREATE TYPE "PaymentType" AS ENUM ('MONTHLY', 'INITIAL_BOOKING', 'DEPOSIT', 'SECURITY_DEPOSIT', 'OTHER');

-- AlterTable
ALTER TABLE "password_reset_tokens" ALTER COLUMN "expiresAt" SET DEFAULT (now() + '15 minutes'::interval);

-- AlterTable
ALTER TABLE "payments" ADD COLUMN     "paymentType" "PaymentType" DEFAULT 'MONTHLY',
ADD COLUMN     "rentMonth" "RentMonth";
