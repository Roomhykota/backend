-- CreateTable
CREATE TABLE "queries" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT,
    "query" TEXT,
    "address" TEXT,
    "contact" TEXT NOT NULL,
    "countryCode" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "queries_pkey" PRIMARY KEY ("id")
);
