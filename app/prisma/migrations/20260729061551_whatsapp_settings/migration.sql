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
    "whatsappConnected" BOOLEAN NOT NULL DEFAULT false
);
INSERT INTO "new_Company" ("createdAt", "document", "documentType", "id", "name") SELECT "createdAt", "document", "documentType", "id", "name" FROM "Company";
DROP TABLE "Company";
ALTER TABLE "new_Company" RENAME TO "Company";
CREATE UNIQUE INDEX "Company_document_key" ON "Company"("document");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
