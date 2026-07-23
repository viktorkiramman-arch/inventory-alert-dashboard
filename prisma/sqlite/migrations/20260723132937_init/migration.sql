-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "email" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "passwordHash" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "Business" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "timezone" TEXT NOT NULL DEFAULT 'Asia/Manila',
    "defaultThreshold" DECIMAL NOT NULL DEFAULT 5,
    "allowNegative" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "BusinessMember" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "businessId" TEXT NOT NULL,
    "role" TEXT NOT NULL DEFAULT 'STAFF',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "BusinessMember_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "BusinessMember_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES "Business" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ProductCategory" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "businessId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "description" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    "archivedAt" DATETIME,
    CONSTRAINT "ProductCategory_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES "Business" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "UnitOfMeasure" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "businessId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "symbol" TEXT NOT NULL,
    "decimalPlaces" INTEGER NOT NULL DEFAULT 0,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    "archivedAt" DATETIME,
    CONSTRAINT "UnitOfMeasure_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES "Business" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Product" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "businessId" TEXT NOT NULL,
    "categoryId" TEXT,
    "unitId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "sku" TEXT NOT NULL,
    "normalizedSku" TEXT NOT NULL,
    "description" TEXT,
    "currentStock" DECIMAL NOT NULL DEFAULT 0,
    "reorderThreshold" DECIMAL NOT NULL DEFAULT 5,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "version" INTEGER NOT NULL DEFAULT 1,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    "archivedAt" DATETIME,
    CONSTRAINT "Product_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES "Business" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Product_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "ProductCategory" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "Product_unitId_fkey" FOREIGN KEY ("unitId") REFERENCES "UnitOfMeasure" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "InventoryMovement" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "businessId" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "actorUserId" TEXT,
    "type" TEXT NOT NULL,
    "quantityDelta" DECIMAL NOT NULL,
    "balanceAfter" DECIMAL NOT NULL,
    "reason" TEXT NOT NULL,
    "notes" TEXT,
    "idempotencyKey" TEXT,
    "correctionOfId" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "InventoryMovement_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES "Business" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "InventoryMovement_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "InventoryMovement_actorUserId_fkey" FOREIGN KEY ("actorUserId") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "InventoryMovement_correctionOfId_fkey" FOREIGN KEY ("correctionOfId") REFERENCES "InventoryMovement" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "InventoryAlert" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "businessId" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'OPEN',
    "severity" TEXT NOT NULL,
    "thresholdValue" DECIMAL NOT NULL,
    "stockValue" DECIMAL NOT NULL,
    "acknowledgedAt" DATETIME,
    "resolvedAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "InventoryAlert_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES "Business" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "InventoryAlert_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "AuditLog" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "businessId" TEXT NOT NULL,
    "actorUserId" TEXT,
    "action" TEXT NOT NULL,
    "entityType" TEXT NOT NULL,
    "entityId" TEXT NOT NULL,
    "previousValue" JSONB,
    "nextValue" JSONB,
    "requestId" TEXT,
    "ipAddress" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "AuditLog_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES "Business" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "AuditLog_actorUserId_fkey" FOREIGN KEY ("actorUserId") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE UNIQUE INDEX "Business_slug_key" ON "Business"("slug");

-- CreateIndex
CREATE INDEX "BusinessMember_businessId_role_idx" ON "BusinessMember"("businessId", "role");

-- CreateIndex
CREATE UNIQUE INDEX "BusinessMember_userId_businessId_key" ON "BusinessMember"("userId", "businessId");

-- CreateIndex
CREATE INDEX "ProductCategory_businessId_name_idx" ON "ProductCategory"("businessId", "name");

-- CreateIndex
CREATE UNIQUE INDEX "ProductCategory_businessId_slug_key" ON "ProductCategory"("businessId", "slug");

-- CreateIndex
CREATE INDEX "UnitOfMeasure_businessId_name_idx" ON "UnitOfMeasure"("businessId", "name");

-- CreateIndex
CREATE UNIQUE INDEX "UnitOfMeasure_businessId_symbol_key" ON "UnitOfMeasure"("businessId", "symbol");

-- CreateIndex
CREATE INDEX "Product_businessId_status_name_idx" ON "Product"("businessId", "status", "name");

-- CreateIndex
CREATE INDEX "Product_businessId_categoryId_idx" ON "Product"("businessId", "categoryId");

-- CreateIndex
CREATE INDEX "Product_businessId_currentStock_reorderThreshold_idx" ON "Product"("businessId", "currentStock", "reorderThreshold");

-- CreateIndex
CREATE INDEX "Product_businessId_updatedAt_idx" ON "Product"("businessId", "updatedAt");

-- CreateIndex
CREATE UNIQUE INDEX "Product_businessId_normalizedSku_key" ON "Product"("businessId", "normalizedSku");

-- CreateIndex
CREATE INDEX "InventoryMovement_businessId_productId_createdAt_idx" ON "InventoryMovement"("businessId", "productId", "createdAt");

-- CreateIndex
CREATE INDEX "InventoryMovement_businessId_type_createdAt_idx" ON "InventoryMovement"("businessId", "type", "createdAt");

-- CreateIndex
CREATE INDEX "InventoryMovement_businessId_createdAt_idx" ON "InventoryMovement"("businessId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "InventoryMovement_businessId_idempotencyKey_key" ON "InventoryMovement"("businessId", "idempotencyKey");

-- CreateIndex
CREATE INDEX "InventoryAlert_businessId_status_severity_idx" ON "InventoryAlert"("businessId", "status", "severity");

-- CreateIndex
CREATE INDEX "InventoryAlert_businessId_productId_createdAt_idx" ON "InventoryAlert"("businessId", "productId", "createdAt");

-- CreateIndex
CREATE INDEX "AuditLog_businessId_entityType_entityId_idx" ON "AuditLog"("businessId", "entityType", "entityId");

-- CreateIndex
CREATE INDEX "AuditLog_businessId_actorUserId_createdAt_idx" ON "AuditLog"("businessId", "actorUserId", "createdAt");

-- CreateIndex
CREATE INDEX "AuditLog_businessId_createdAt_idx" ON "AuditLog"("businessId", "createdAt");

-- Enforce append-only ledgers even when the database is accessed outside the app.
CREATE TRIGGER "InventoryMovement_no_update"
BEFORE UPDATE ON "InventoryMovement"
BEGIN
    SELECT RAISE(ABORT, 'Inventory movements are append-only');
END;

CREATE TRIGGER "InventoryMovement_no_delete"
BEFORE DELETE ON "InventoryMovement"
BEGIN
    SELECT RAISE(ABORT, 'Inventory movements are append-only');
END;

CREATE TRIGGER "AuditLog_no_update"
BEFORE UPDATE ON "AuditLog"
BEGIN
    SELECT RAISE(ABORT, 'Audit logs are append-only');
END;

CREATE TRIGGER "AuditLog_no_delete"
BEFORE DELETE ON "AuditLog"
BEGIN
    SELECT RAISE(ABORT, 'Audit logs are append-only');
END;

-- Keep stock and all cross-record references inside the owning business.
CREATE TRIGGER "Product_validate_insert"
BEFORE INSERT ON "Product"
BEGIN
    SELECT CASE
        WHEN NEW."currentStock" < 0
             AND COALESCE((SELECT "allowNegative" FROM "Business" WHERE "id" = NEW."businessId"), 0) = 0
        THEN RAISE(ABORT, 'Negative stock is disabled')
    END;
    SELECT CASE
        WHEN NOT EXISTS (
            SELECT 1 FROM "UnitOfMeasure"
            WHERE "id" = NEW."unitId" AND "businessId" = NEW."businessId"
        )
        THEN RAISE(ABORT, 'Unit belongs to another business')
    END;
    SELECT CASE
        WHEN NEW."categoryId" IS NOT NULL AND NOT EXISTS (
            SELECT 1 FROM "ProductCategory"
            WHERE "id" = NEW."categoryId" AND "businessId" = NEW."businessId"
        )
        THEN RAISE(ABORT, 'Category belongs to another business')
    END;
END;

CREATE TRIGGER "Product_validate_update"
BEFORE UPDATE ON "Product"
BEGIN
    SELECT CASE
        WHEN NEW."currentStock" < 0
             AND COALESCE((SELECT "allowNegative" FROM "Business" WHERE "id" = NEW."businessId"), 0) = 0
        THEN RAISE(ABORT, 'Negative stock is disabled')
    END;
    SELECT CASE
        WHEN NOT EXISTS (
            SELECT 1 FROM "UnitOfMeasure"
            WHERE "id" = NEW."unitId" AND "businessId" = NEW."businessId"
        )
        THEN RAISE(ABORT, 'Unit belongs to another business')
    END;
    SELECT CASE
        WHEN NEW."categoryId" IS NOT NULL AND NOT EXISTS (
            SELECT 1 FROM "ProductCategory"
            WHERE "id" = NEW."categoryId" AND "businessId" = NEW."businessId"
        )
        THEN RAISE(ABORT, 'Category belongs to another business')
    END;
END;

CREATE TRIGGER "InventoryMovement_validate_business"
BEFORE INSERT ON "InventoryMovement"
BEGIN
    SELECT CASE
        WHEN NOT EXISTS (
            SELECT 1 FROM "Product"
            WHERE "id" = NEW."productId" AND "businessId" = NEW."businessId"
        )
        THEN RAISE(ABORT, 'Product belongs to another business')
    END;
    SELECT CASE
        WHEN NEW."actorUserId" IS NOT NULL AND NOT EXISTS (
            SELECT 1 FROM "BusinessMember"
            WHERE "userId" = NEW."actorUserId" AND "businessId" = NEW."businessId"
        )
        THEN RAISE(ABORT, 'Actor is not a member of this business')
    END;
END;

CREATE TRIGGER "InventoryAlert_validate_business"
BEFORE INSERT ON "InventoryAlert"
BEGIN
    SELECT CASE
        WHEN NOT EXISTS (
            SELECT 1 FROM "Product"
            WHERE "id" = NEW."productId" AND "businessId" = NEW."businessId"
        )
        THEN RAISE(ABORT, 'Product belongs to another business')
    END;
END;

CREATE TRIGGER "AuditLog_validate_business"
BEFORE INSERT ON "AuditLog"
WHEN NEW."actorUserId" IS NOT NULL
BEGIN
    SELECT CASE
        WHEN NOT EXISTS (
            SELECT 1 FROM "BusinessMember"
            WHERE "userId" = NEW."actorUserId" AND "businessId" = NEW."businessId"
        )
        THEN RAISE(ABORT, 'Actor is not a member of this business')
    END;
END;
