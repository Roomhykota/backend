-- DropForeignKey
ALTER TABLE "transactions" DROP CONSTRAINT "transactions_roomId_fkey";

-- AlterTable
ALTER TABLE "TransactionMapping" ALTER COLUMN "roomId" DROP NOT NULL;

-- AlterTable
ALTER TABLE "transactions" ALTER COLUMN "roomId" DROP NOT NULL;

-- AddForeignKey
ALTER TABLE "transactions" ADD CONSTRAINT "transactions_roomId_fkey" FOREIGN KEY ("roomId") REFERENCES "chat_rooms"("id") ON DELETE SET NULL ON UPDATE CASCADE;
