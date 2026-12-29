CREATE TABLE "Order" (
    "reference" TEXT NOT NULL PRIMARY KEY,
    "customerName" TEXT NOT NULL,
    "email" TEXT,
    "service" TEXT NOT NULL,
    "receivedAt" TEXT NOT NULL,
    "stage" TEXT NOT NULL,
    "stageSince" TEXT,
    "neededBy" TEXT,
    "heldFrom" TEXT,
    "holdReason" TEXT,
    "version" INTEGER NOT NULL DEFAULT 0,
    "demo" BOOLEAN NOT NULL DEFAULT false
);

CREATE TABLE "Change" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "reference" TEXT NOT NULL,
    "fromStage" TEXT NOT NULL,
    "toStage" TEXT NOT NULL,
    "employee" TEXT NOT NULL,
    "changedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "reason" TEXT,
    CONSTRAINT "Change_reference_fkey" FOREIGN KEY ("reference") REFERENCES "Order" ("reference") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX "Change_reference_id_idx" ON "Change"("reference", "id");
