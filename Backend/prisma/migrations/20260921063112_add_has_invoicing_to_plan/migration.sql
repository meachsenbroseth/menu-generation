-- AlterTable
ALTER TABLE "Plan" ADD COLUMN     "hasInvoicing" BOOLEAN NOT NULL DEFAULT true;

-- Update existing default plans
UPDATE "Plan" SET "hasInvoicing" = false WHERE "name" = 'Starter';
UPDATE "Plan" SET "hasInvoicing" = true WHERE "name" = 'Grow';

