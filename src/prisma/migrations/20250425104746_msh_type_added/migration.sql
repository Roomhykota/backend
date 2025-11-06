-- CreateEnum
CREATE TYPE "MessageType" AS ENUM ('TEXT', 'PAYMENT');

-- AlterTable
ALTER TABLE "messages" ADD COLUMN     "type" "MessageType";
