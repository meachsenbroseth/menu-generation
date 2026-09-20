-- AlterTable
ALTER TABLE "Plan" ADD COLUMN     "billingInterval" TEXT NOT NULL DEFAULT 'month',
ADD COLUMN     "isActive" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "maxBannerSlides" INTEGER NOT NULL DEFAULT 3,
ADD COLUMN     "maxMenuItems" INTEGER NOT NULL DEFAULT 20;

-- Update existing default plans
UPDATE "Plan" SET "maxMenuItems" = 500, "maxBannerSlides" = 10 WHERE "name" = 'Grow';
UPDATE "Plan" SET "maxMenuItems" = 20, "maxBannerSlides" = 3 WHERE "name" = 'Starter';

