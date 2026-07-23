import { describe, expect, it } from "vitest";
import { productInputSchema, stockAdjustmentSchema } from "./validation";

describe("validation", () => {
  it("rejects malformed product data", () => {
    const result = productInputSchema.safeParse({ name: "A", sku: "?", unitId: "", reorderThreshold: -1, initialStock: 0 });
    expect(result.success).toBe(false);
  });

  it("requires an idempotency key for adjustments", () => {
    const result = stockAdjustmentSchema.safeParse({ type: "RECEIVED", quantity: 3, reason: "Delivery", version: 1 });
    expect(result.success).toBe(false);
  });

  it("rejects negative quantities for directional movements", () => {
    const result = stockAdjustmentSchema.safeParse({
      type: "RECEIVED",
      quantity: -3,
      reason: "Delivery",
      version: 1,
      idempotencyKey: "3d554fa7-e2f4-4a2d-b662-66724c588391"
    });
    expect(result.success).toBe(false);
  });

  it("accepts signed stock-count corrections", () => {
    const result = stockAdjustmentSchema.safeParse({
      type: "CORRECTION",
      quantity: -3,
      reason: "Physical count",
      version: 1,
      idempotencyKey: "3d554fa7-e2f4-4a2d-b662-66724c588391"
    });
    expect(result.success).toBe(true);
  });
});
