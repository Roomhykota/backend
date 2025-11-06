-- CreateTable
CREATE TABLE "transactions" (
    "id" TEXT NOT NULL,
    "mihpayid" TEXT NOT NULL,
    "bank_ref_num" TEXT,
    "amount" DECIMAL(65,30) NOT NULL,
    "txn_id" TEXT NOT NULL,
    "product_info" TEXT NOT NULL,
    "first_name" TEXT NOT NULL,
    "bank_code" TEXT,
    "payment_source" TEXT NOT NULL,
    "card_type" TEXT,
    "net_amount_debit" DECIMAL(65,30) NOT NULL,
    "disc" DECIMAL(65,30) NOT NULL DEFAULT 0,
    "payment_mode" TEXT NOT NULL,
    "pg_type" TEXT NOT NULL,
    "card_no" TEXT,
    "status" TEXT NOT NULL,
    "error_message" TEXT,
    "error_code" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "tenantId" TEXT NOT NULL,
    "ownerId" TEXT NOT NULL,

    CONSTRAINT "transactions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "transactions_mihpayid_key" ON "transactions"("mihpayid");

-- AddForeignKey
ALTER TABLE "transactions" ADD CONSTRAINT "transactions_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "transactions" ADD CONSTRAINT "transactions_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
