/*
  Warnings:

  - You are about to drop the column `whatsappVerifyToken` on the `Company` table. All the data in the column will be lost.

*/
-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Company" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "documentType" TEXT NOT NULL,
    "document" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "whatsappPhoneId" TEXT,
    "whatsappAccessToken" TEXT,
    "whatsappConnected" BOOLEAN NOT NULL DEFAULT false,
    "whatsappBusinessAccountId" TEXT,
    "whatsappConnectedAt" DATETIME,
    "whatsappLastMessageAt" DATETIME,
    "weeklyReportEnabled" BOOLEAN NOT NULL DEFAULT false,
    "weeklyReportDay" TEXT,
    "weeklyReportHour" TEXT,
    "weeklyReportFormat" TEXT NOT NULL DEFAULT 'texto'
);
INSERT INTO "new_Company" ("createdAt", "document", "documentType", "id", "name", "weeklyReportDay", "weeklyReportEnabled", "weeklyReportFormat", "weeklyReportHour", "whatsappAccessToken", "whatsappBusinessAccountId", "whatsappConnected", "whatsappConnectedAt", "whatsappLastMessageAt", "whatsappPhoneId") SELECT "createdAt", "document", "documentType", "id", "name", "weeklyReportDay", "weeklyReportEnabled", "weeklyReportFormat", "weeklyReportHour", "whatsappAccessToken", "whatsappBusinessAccountId", "whatsappConnected", "whatsappConnectedAt", "whatsappLastMessageAt", "whatsappPhoneId" FROM "Company";
DROP TABLE "Company";
ALTER TABLE "new_Company" RENAME TO "Company";
CREATE UNIQUE INDEX "Company_document_key" ON "Company"("document");
CREATE UNIQUE INDEX "Company_whatsappPhoneId_key" ON "Company"("whatsappPhoneId");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
