-- AlterTable
ALTER TABLE "Invoice" ALTER COLUMN "taxUsd" DROP NOT NULL,
ALTER COLUMN "taxKhr" DROP NOT NULL;

-- AlterTable
ALTER TABLE "Restaurant" DROP COLUMN "vatRate";
