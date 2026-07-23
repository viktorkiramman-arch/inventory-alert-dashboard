import { describe, expect, it } from "vitest";
import { calculateNextStock, hasAllowedPrecision, normalizeSku, signedQuantity, stockStatus } from "./inventory";

describe("inventory rules", () => {
  it("normalizes SKUs consistently", () => {
    expect(normalizeSku(" cafe  beans  01 ")).toBe("CAFE-BEANS-01");
  });

  it("signs movement quantities", () => {
    expect(signedQuantity("RECEIVED", 5)).toBe(5);
    expect(signedQuantity("DAMAGED", 5)).toBe(-5);
    expect(signedQuantity("CORRECTION", -2)).toBe(-2);
  });

  it("prevents negative stock", () => {
    expect(() => calculateNextStock({ currentStock: 2, type: "SALE_OR_USAGE", quantity: 3, allowNegative: false })).toThrow();
  });

  it("calculates status boundaries", () => {
    expect(stockStatus({ currentStock: 0, reorderThreshold: 5, status: "ACTIVE" })).toBe("OUT");
    expect(stockStatus({ currentStock: 5, reorderThreshold: 5, status: "ACTIVE" })).toBe("LOW");
    expect(stockStatus({ currentStock: 6, reorderThreshold: 5, status: "ACTIVE" })).toBe("HEALTHY");
    expect(stockStatus({ currentStock: 6, reorderThreshold: 5, status: "ARCHIVED" })).toBe("ARCHIVED");
  });

  it("enforces unit precision", () => {
    expect(hasAllowedPrecision(2, 0)).toBe(true);
    expect(hasAllowedPrecision(2.5, 0)).toBe(false);
    expect(hasAllowedPrecision(2.125, 3)).toBe(true);
  });
});
