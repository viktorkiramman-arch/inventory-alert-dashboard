import type { MovementType, Product, StockStatus } from "@/types/inventory";

const REMOVAL_TYPES: MovementType[] = ["SALE_OR_USAGE", "DAMAGED", "LOST"];
const ADDITION_TYPES: MovementType[] = ["INITIAL_STOCK", "RECEIVED", "RETURNED"];

export class InventoryRuleError extends Error {
  constructor(message: string, public code: string) {
    super(message);
    this.name = "InventoryRuleError";
  }
}

export function normalizeSku(value: string): string {
  return value.trim().toUpperCase().replace(/\s+/g, "-");
}

export function stockStatus(product: Pick<Product, "currentStock" | "reorderThreshold" | "status">): StockStatus {
  if (product.status === "ARCHIVED") return "ARCHIVED";
  if (product.currentStock <= 0) return "OUT";
  if (product.currentStock <= product.reorderThreshold) return "LOW";
  return "HEALTHY";
}

export function signedQuantity(type: MovementType, quantity: number): number {
  if (ADDITION_TYPES.includes(type)) return Math.abs(quantity);
  if (REMOVAL_TYPES.includes(type)) return -Math.abs(quantity);
  return quantity;
}

export function calculateNextStock(input: {
  currentStock: number;
  type: MovementType;
  quantity: number;
  allowNegative: boolean;
}): number {
  const delta = signedQuantity(input.type, input.quantity);
  const next = roundQuantity(input.currentStock + delta);
  if (!input.allowNegative && next < 0) {
    throw new InventoryRuleError("This adjustment would make stock negative.", "NEGATIVE_STOCK");
  }
  return next;
}

export function roundQuantity(value: number): number {
  return Math.round((value + Number.EPSILON) * 1000) / 1000;
}

export function hasAllowedPrecision(value: number, decimalPlaces: number): boolean {
  const multiplier = 10 ** decimalPlaces;
  return Math.abs(value * multiplier - Math.round(value * multiplier)) < 1e-8;
}

export function isRemovalType(type: MovementType): boolean {
  return REMOVAL_TYPES.includes(type);
}

export const movementLabels: Record<MovementType, string> = {
  INITIAL_STOCK: "Initial stock",
  RECEIVED: "Stock received",
  SALE_OR_USAGE: "Sale or usage",
  DAMAGED: "Damaged",
  LOST: "Lost",
  RETURNED: "Returned",
  CORRECTION: "Stock-count correction",
  MANUAL_ADJUSTMENT: "Manual adjustment"
};
