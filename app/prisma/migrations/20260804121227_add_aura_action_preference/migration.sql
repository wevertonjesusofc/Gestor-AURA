-- CreateTable
CREATE TABLE "AuraActionPreference" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "actionKey" TEXT NOT NULL,
    "snoozedUntil" DATETIME,
    "resolvedAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    "companyId" TEXT NOT NULL,
    CONSTRAINT "AuraActionPreference_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "AuraActionPreference_companyId_actionKey_key" ON "AuraActionPreference"("companyId", "actionKey");
