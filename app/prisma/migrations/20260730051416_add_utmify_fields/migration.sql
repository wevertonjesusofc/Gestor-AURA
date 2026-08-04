-- AlterTable
ALTER TABLE "Company" ADD COLUMN "utmifyDashboardId" TEXT;
ALTER TABLE "Company" ADD COLUMN "utmifyOrdersToken" TEXT;
ALTER TABLE "Company" ADD COLUMN "utmifyQueryApiKey" TEXT;

-- AlterTable
ALTER TABLE "Lead" ADD COLUMN "adCost" REAL;
ALTER TABLE "Lead" ADD COLUMN "channel" TEXT;
