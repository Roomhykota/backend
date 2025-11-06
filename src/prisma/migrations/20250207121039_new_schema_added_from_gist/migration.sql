/*
  Warnings:

  - You are about to drop the column `adminTeamId` on the `Documents` table. All the data in the column will be lost.
  - You are about to drop the column `address` on the `admin_teams` table. All the data in the column will be lost.
  - You are about to drop the column `currentProof` on the `admin_teams` table. All the data in the column will be lost.
  - You are about to drop the column `dateOfBirth` on the `admin_teams` table. All the data in the column will be lost.
  - You are about to drop the column `deletedAt` on the `admin_teams` table. All the data in the column will be lost.
  - You are about to drop the column `emergencyContactName` on the `admin_teams` table. All the data in the column will be lost.
  - You are about to drop the column `emergencyContactPhone` on the `admin_teams` table. All the data in the column will be lost.
  - You are about to drop the column `emergencyContactRelationship` on the `admin_teams` table. All the data in the column will be lost.
  - You are about to drop the column `gender` on the `admin_teams` table. All the data in the column will be lost.
  - You are about to drop the column `permanentAddress` on the `admin_teams` table. All the data in the column will be lost.
  - You are about to drop the column `profession` on the `admin_teams` table. All the data in the column will be lost.
  - You are about to drop the column `roleId` on the `admin_teams` table. All the data in the column will be lost.
  - You are about to drop the column `roomPreference` on the `admin_teams` table. All the data in the column will be lost.
  - You are about to drop the column `specialRequirements` on the `admin_teams` table. All the data in the column will be lost.
  - You are about to drop the column `stayDuration` on the `admin_teams` table. All the data in the column will be lost.
  - You are about to drop the column `userId` on the `tenants` table. All the data in the column will be lost.
  - You are about to drop the column `adminTeamId` on the `user_refresh_tokens` table. All the data in the column will be lost.
  - You are about to drop the `email_verifications` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `users` table. If the table is not empty, all the data it contains will be lost.
  - A unique constraint covering the columns `[email]` on the table `tenants` will be added. If there are existing duplicate values, this will fail.
  - Made the column `password` on table `admin_teams` required. This step will fail if there are existing NULL values in that column.
  - Added the required column `ownerId` to the `properties` table without a default value. This is not possible if the table is not empty.
  - Added the required column `email` to the `tenants` table without a default value. This is not possible if the table is not empty.
  - Added the required column `firstName` to the `tenants` table without a default value. This is not possible if the table is not empty.

*/
-- CreateEnum
CREATE TYPE "DashboardUserRole" AS ENUM ('TENANT', 'PROPERTY_OWNER', 'SUPER_ADMIN', 'ADMIN_TEAM');

-- DropForeignKey
ALTER TABLE "Documents" DROP CONSTRAINT "Documents_adminTeamId_fkey";

-- DropForeignKey
ALTER TABLE "admin_teams" DROP CONSTRAINT "admin_teams_roleId_fkey";

-- DropForeignKey
ALTER TABLE "email_verifications" DROP CONSTRAINT "email_verifications_userId_fkey";

-- DropForeignKey
ALTER TABLE "tenants" DROP CONSTRAINT "tenants_userId_fkey";

-- DropForeignKey
ALTER TABLE "user_refresh_tokens" DROP CONSTRAINT "user_refresh_tokens_adminTeamId_fkey";

-- DropIndex
DROP INDEX "admin_teams_phone_idx";

-- DropIndex
DROP INDEX "admin_teams_phone_key";

-- DropIndex
DROP INDEX "tenants_propertyId_userId_idx";

-- DropIndex
DROP INDEX "tenants_userId_key";

-- AlterTable
ALTER TABLE "Documents" DROP COLUMN "adminTeamId",
ADD COLUMN     "customerId" TEXT;

-- AlterTable
ALTER TABLE "admin_teams" DROP COLUMN "address",
DROP COLUMN "currentProof",
DROP COLUMN "dateOfBirth",
DROP COLUMN "deletedAt",
DROP COLUMN "emergencyContactName",
DROP COLUMN "emergencyContactPhone",
DROP COLUMN "emergencyContactRelationship",
DROP COLUMN "gender",
DROP COLUMN "permanentAddress",
DROP COLUMN "profession",
DROP COLUMN "roleId",
DROP COLUMN "roomPreference",
DROP COLUMN "specialRequirements",
DROP COLUMN "stayDuration",
ADD COLUMN     "image" TEXT,
ALTER COLUMN "phone" DROP NOT NULL,
ALTER COLUMN "password" SET NOT NULL,
ALTER COLUMN "password" DROP DEFAULT;

-- AlterTable
ALTER TABLE "properties" ADD COLUMN     "ownerId" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "tenants" DROP COLUMN "userId",
ADD COLUMN     "address" TEXT,
ADD COLUMN     "email" TEXT NOT NULL,
ADD COLUMN     "firstName" TEXT NOT NULL,
ADD COLUMN     "lastName" TEXT,
ADD COLUMN     "phone" TEXT;

-- AlterTable
ALTER TABLE "user_refresh_tokens" DROP COLUMN "adminTeamId",
ADD COLUMN     "dashboardUserId" TEXT;

-- DropTable
DROP TABLE "email_verifications";

-- DropTable
DROP TABLE "users";

-- CreateTable
CREATE TABLE "dashboard_users" (
    "id" TEXT NOT NULL,
    "firstName" TEXT,
    "lastName" TEXT,
    "email" TEXT NOT NULL,
    "password" TEXT NOT NULL,
    "role" "DashboardUserRole",
    "phone" TEXT,
    "address" TEXT,
    "referralCode" TEXT,
    "isVerified" BOOLEAN NOT NULL DEFAULT false,
    "isDisabled" BOOLEAN NOT NULL DEFAULT false,
    "image" TEXT,
    "description" TEXT,
    "schedule" TEXT,
    "status" BOOLEAN,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "dashboard_users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "customers" (
    "id" TEXT NOT NULL,
    "firstName" TEXT NOT NULL,
    "lastName" TEXT,
    "gender" "Gender" NOT NULL,
    "dateOfBirth" TIMESTAMP(3) NOT NULL,
    "phone" TEXT NOT NULL,
    "address" TEXT,
    "email" TEXT NOT NULL,
    "emergencyContactName" TEXT,
    "emergencyContactPhone" TEXT,
    "emergencyContactRelationship" TEXT,
    "permanentAddress" TEXT,
    "currentProof" TEXT,
    "profession" TEXT,
    "stayDuration" TEXT,
    "roomPreference" TEXT,
    "specialRequirements" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "customers_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "dashboard_users_email_key" ON "dashboard_users"("email");

-- CreateIndex
CREATE UNIQUE INDEX "customers_phone_key" ON "customers"("phone");

-- CreateIndex
CREATE UNIQUE INDEX "customers_email_key" ON "customers"("email");

-- CreateIndex
CREATE INDEX "customers_phone_email_idx" ON "customers"("phone", "email");

-- CreateIndex
CREATE UNIQUE INDEX "tenants_email_key" ON "tenants"("email");

-- AddForeignKey
ALTER TABLE "user_refresh_tokens" ADD CONSTRAINT "user_refresh_tokens_dashboardUserId_fkey" FOREIGN KEY ("dashboardUserId") REFERENCES "dashboard_users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "properties" ADD CONSTRAINT "properties_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "property_owners"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Documents" ADD CONSTRAINT "Documents_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "customers"("id") ON DELETE SET NULL ON UPDATE CASCADE;
