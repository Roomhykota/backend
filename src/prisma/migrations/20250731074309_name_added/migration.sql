/*
  Warnings:

  - You are about to drop the column `fullName` on the `enquiries` table. All the data in the column will be lost.
  - Added the required column `name` to the `enquiries` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "enquiries" DROP COLUMN "fullName",
ADD COLUMN     "name" TEXT NOT NULL;
