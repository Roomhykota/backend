-- CreateTable
CREATE TABLE "TransactionMapping" (
    "txnId" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "ownerId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TransactionMapping_pkey" PRIMARY KEY ("txnId")
);
