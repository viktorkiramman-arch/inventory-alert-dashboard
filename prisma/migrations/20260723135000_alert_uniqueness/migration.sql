CREATE UNIQUE INDEX "InventoryAlert_one_active_per_product"
ON "InventoryAlert"("businessId", "productId")
WHERE "status" IN ('OPEN', 'ACKNOWLEDGED');

CREATE TRIGGER "InventoryAlert_validate_business_update"
BEFORE UPDATE OF "businessId", "productId" ON "InventoryAlert"
FOR EACH ROW EXECUTE FUNCTION validate_alert_business();
