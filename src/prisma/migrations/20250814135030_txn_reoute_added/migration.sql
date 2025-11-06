-- CreateEnum
CREATE TYPE "TxnRoute" AS ENUM ('PRODUCT_PAGE', 'CHAT_PAGE');

-- AlterTable
ALTER TABLE "transactions" ADD COLUMN     "txnRoute" "TxnRoute" NOT NULL DEFAULT 'CHAT_PAGE';
