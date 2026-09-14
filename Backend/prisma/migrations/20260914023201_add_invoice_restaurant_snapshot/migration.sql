-- AlterTable
ALTER TABLE "Invoice" ADD COLUMN     "restaurantAddressSnapshot" TEXT,
ADD COLUMN     "restaurantNameSnapshot" TEXT,
ADD COLUMN     "restaurantPhoneSnapshot" TEXT,
ADD COLUMN     "restaurantTaxIdSnapshot" TEXT;
