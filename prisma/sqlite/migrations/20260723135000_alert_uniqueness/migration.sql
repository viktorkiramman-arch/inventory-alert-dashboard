CREATE UNIQUE INDEX "InventoryAlert_one_active_per_product"
ON "InventoryAlert"("businessId", "productId")
WHERE "status" IN ('OPEN', 'ACKNOWLEDGED');

CREATE TRIGGER "InventoryAlert_validate_business_update"
BEFORE UPDATE OF "businessId", "productId" ON "InventoryAlert"
BEGIN
    SELECT CASE
        WHEN NOT EXISTS (
            SELECT 1 FROM "Product"
            WHERE "id" = NEW."productId" AND "businessId" = NEW."businessId"
        )
        THEN RAISE(ABORT, 'Product belongs to another business')
    END;
END;
