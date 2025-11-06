/*
  Warnings:

  - You are about to drop the `_RoleToPermission` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `permissions` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE "_RoleToPermission" DROP CONSTRAINT "_RoleToPermission_A_fkey";

-- DropForeignKey
ALTER TABLE "_RoleToPermission" DROP CONSTRAINT "_RoleToPermission_B_fkey";

-- AlterTable
ALTER TABLE "roles" ADD COLUMN     "permissions" TEXT[];

-- DropTable
DROP TABLE "_RoleToPermission";

-- DropTable
DROP TABLE "permissions";
