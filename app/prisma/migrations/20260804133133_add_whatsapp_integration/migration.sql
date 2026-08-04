-- CreateTable
CREATE TABLE "WhatsAppConversation" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "phoneNumber" TEXT NOT NULL,
    "lastIntent" TEXT,
    "context" TEXT,
    "lastMessageAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    "companyId" TEXT NOT NULL,
    CONSTRAINT "WhatsAppConversation_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "WhatsAppMessageLog" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "direction" TEXT NOT NULL,
    "messageType" TEXT NOT NULL,
    "intent" TEXT,
    "status" TEXT NOT NULL,
    "externalMessageId" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "companyId" TEXT NOT NULL,
    CONSTRAINT "WhatsAppMessageLog_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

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
    "whatsappVerifyToken" TEXT,
    "whatsappConnectedAt" DATETIME,
    "whatsappLastMessageAt" DATETIME,
    "weeklyReportEnabled" BOOLEAN NOT NULL DEFAULT false,
    "weeklyReportDay" TEXT,
    "weeklyReportHour" TEXT,
    "weeklyReportFormat" TEXT NOT NULL DEFAULT 'texto'
);
INSERT INTO "new_Company" ("createdAt", "document", "documentType", "id", "name", "whatsappAccessToken", "whatsappConnected", "whatsappPhoneId") SELECT "createdAt", "document", "documentType", "id", "name", "whatsappAccessToken", "whatsappConnected", "whatsappPhoneId" FROM "Company";
DROP TABLE "Company";
ALTER TABLE "new_Company" RENAME TO "Company";
CREATE UNIQUE INDEX "Company_document_key" ON "Company"("document");
CREATE UNIQUE INDEX "Company_whatsappPhoneId_key" ON "Company"("whatsappPhoneId");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

-- CreateIndex
CREATE UNIQUE INDEX "WhatsAppConversation_companyId_phoneNumber_key" ON "WhatsAppConversation"("companyId", "phoneNumber");

-- CreateIndex
CREATE UNIQUE INDEX "WhatsAppMessageLog_externalMessageId_key" ON "WhatsAppMessageLog"("externalMessageId");
