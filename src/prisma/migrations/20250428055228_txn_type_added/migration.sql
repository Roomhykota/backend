-- CreateEnum
CREATE TYPE "TxnType" AS ENUM ('INITIAL_BOOKING');

-- AlterTable
ALTER TABLE "transactions" ADD COLUMN     "txnType" "TxnType";
