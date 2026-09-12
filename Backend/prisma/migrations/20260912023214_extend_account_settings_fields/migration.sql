-- DropForeignKey
ALTER TABLE "Restaurant" DROP CONSTRAINT "Restaurant_ownerId_fkey";

-- AlterTable
ALTER TABLE "Restaurant" ADD COLUMN     "address" TEXT,
ADD COLUMN     "defaultCurrency" TEXT NOT NULL DEFAULT 'KHR',
ADD COLUMN     "defaultLanguage" TEXT NOT NULL DEFAULT 'bilingual',
ADD COLUMN     "invoicePrefix" TEXT NOT NULL DEFAULT 'POS',
ADD COLUMN     "logoUrl" TEXT,
ADD COLUMN     "roundingMode" TEXT NOT NULL DEFAULT '100',
ADD COLUMN     "taxId" TEXT,
ADD COLUMN     "vatRate" DOUBLE PRECISION NOT NULL DEFAULT 10;

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "avatar" TEXT,
ADD COLUMN     "phone" TEXT;

-- AddForeignKey
ALTER TABLE "Restaurant" ADD CONSTRAINT "Restaurant_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
