import { randomUUID } from "node:crypto";
import { calculateNextStock, hasAllowedPrecision, normalizeSku, signedQuantity, stockStatus } from "@/domain/inventory";
import type { CategoryInput, ProductInput, ProductUpdateInput, StockAdjustmentInput } from "@/domain/validation";
import { AppError } from "@/lib/http";
import type { Category, DashboardSummary, InventoryMovement, Product, ProductFilters, UnitOfMeasure } from "@/types/inventory";

interface DemoState {
  categories: Category[];
  units: UnitOfMeasure[];
  products: Product[];
  movements: InventoryMovement[];
  idempotency: Map<string, string>;
}

declare global {
  var stockSignalDemoState: DemoState | undefined;
}

const now = new Date();
const daysAgo = (days: number, hour = 10) => {
  const date = new Date(now);
  date.setDate(date.getDate() - days);
  date.setHours(hour, 0, 0, 0);
  return date.toISOString();
};

function seedState(): DemoState {
  const categories: Category[] = [
    { id: "cat-beverages", name: "Beverages", slug: "beverages", description: "Coffee, tea, and bottled drinks" },
    { id: "cat-packaging", name: "Packaging", slug: "packaging", description: "Cups, boxes, and labels" },
    { id: "cat-cleaning", name: "Cleaning", slug: "cleaning", description: "Cleaning and sanitation supplies" },
    { id: "cat-repair", name: "Repair parts", slug: "repair-parts", description: "Common replacement components" },
    { id: "cat-office", name: "Office supplies", slug: "office-supplies", description: "Paper and daily office consumables" }
  ];
  const units: UnitOfMeasure[] = [
    { id: "unit-piece", name: "Piece", symbol: "pc", decimalPlaces: 0 },
    { id: "unit-box", name: "Box", symbol: "box", decimalPlaces: 0 },
    { id: "unit-pack", name: "Pack", symbol: "pack", decimalPlaces: 0 },
    { id: "unit-kilo", name: "Kilogram", symbol: "kg", decimalPlaces: 3 },
    { id: "unit-liter", name: "Liter", symbol: "L", decimalPlaces: 3 }
  ];
  const products: Product[] = [
    product("prod-coffee", "Coffee Beans - House Blend", "BEV-COF-001", "cat-beverages", "unit-kilo", 18.5, 6, daysAgo(1), "Whole beans for espresso and brewed coffee."),
    product("prod-oat", "Oat Milk 1L", "BEV-OAT-012", "cat-beverages", "unit-piece", 5, 8, daysAgo(0), "Shelf-stable barista oat milk."),
    product("prod-cups", "12 oz Paper Cups", "PKG-CUP-012", "cat-packaging", "unit-box", 2, 4, daysAgo(2), "Box of 500 compostable paper cups."),
    product("prod-lids", "12 oz Cup Lids", "PKG-LID-012", "cat-packaging", "unit-box", 0, 3, daysAgo(3), "Matching lids for 12 oz hot cups."),
    product("prod-labels", "Thermal Shipping Labels", "PKG-LBL-004", "cat-packaging", "unit-pack", 14, 5, daysAgo(6), "4 x 6 inch direct thermal labels."),
    product("prod-sanitizer", "Food-safe Surface Sanitizer", "CLN-SAN-005", "cat-cleaning", "unit-liter", 7.5, 5, daysAgo(4), "Concentrated sanitizer for food-contact surfaces."),
    product("prod-gloves", "Nitrile Gloves - Medium", "CLN-GLV-M", "cat-cleaning", "unit-box", 11, 4, daysAgo(8), "Powder-free disposable gloves."),
    product("prod-fuse", "5A Glass Fuse", "RPR-FUS-005", "cat-repair", "unit-piece", 3, 10, daysAgo(5), "Fast-blow replacement fuse."),
    product("prod-paper", "A4 Copy Paper", "OFF-PAP-A4", "cat-office", "unit-pack", 22, 6, daysAgo(10), "500 sheets, 80 gsm."),
    { ...product("prod-legacy", "Legacy Receipt Roll", "OFF-RCP-OLD", "cat-office", "unit-box", 0, 0, daysAgo(80), "Discontinued receipt-roll format."), status: "ARCHIVED", archivedAt: daysAgo(60) }
  ];
  const movements: InventoryMovement[] = [
    movement("mov-1", products[0], "RECEIVED", 12.5, 18.5, "Supplier delivery", daysAgo(1), "Maya Santos"),
    movement("mov-2", products[1], "SALE_OR_USAGE", -7, 5, "Daily café usage", daysAgo(0), "Noah Reyes"),
    movement("mov-3", products[2], "DAMAGED", -1, 2, "Water-damaged carton", daysAgo(2), "Maya Santos"),
    movement("mov-4", products[3], "SALE_OR_USAGE", -3, 0, "Daily café usage", daysAgo(3), "Noah Reyes"),
    movement("mov-5", products[5], "CORRECTION", 0.5, 7.5, "Physical count correction", daysAgo(4), "Maya Santos"),
    movement("mov-6", products[7], "DAMAGED", -2, 3, "Cracked during inspection", daysAgo(5), "Noah Reyes"),
    movement("mov-7", products[4], "RECEIVED", 10, 14, "Packaging restock", daysAgo(6), "Maya Santos"),
    movement("mov-8", products[8], "RECEIVED", 20, 22, "Office supply delivery", daysAgo(10), "Maya Santos"),
    movement("mov-9", products[0], "SALE_OR_USAGE", -8, 6, "Coffee production", daysAgo(25), "Noah Reyes"),
    movement("mov-10", products[0], "RECEIVED", 14, 14, "Monthly supplier delivery", daysAgo(40), "Maya Santos"),
    movement("mov-11", products[6], "LOST", -1, 11, "Unaccounted box after count", daysAgo(55), "Maya Santos"),
    movement("mov-12", products[9], "MANUAL_ADJUSTMENT", -2, 0, "Close-out before archiving", daysAgo(60), "Maya Santos")
  ];
  return { categories, units, products, movements, idempotency: new Map() };
}

function product(id: string, name: string, sku: string, categoryId: string, unitId: string, currentStock: number, reorderThreshold: number, updatedAt: string, description: string): Product {
  const unit = seedUnitsLookup(unitId);
  const categoryName = seedCategoryName(categoryId);
  return { id, name, sku, description, categoryId, categoryName, unitId, unitName: unit.name, unitSymbol: unit.symbol, decimalPlaces: unit.decimalPlaces, currentStock, reorderThreshold, status: "ACTIVE", version: 1, createdAt: daysAgo(120), updatedAt, archivedAt: null };
}

function seedUnitsLookup(id: string): UnitOfMeasure {
  const map: Record<string, UnitOfMeasure> = {
    "unit-piece": { id: "unit-piece", name: "Piece", symbol: "pc", decimalPlaces: 0 },
    "unit-box": { id: "unit-box", name: "Box", symbol: "box", decimalPlaces: 0 },
    "unit-pack": { id: "unit-pack", name: "Pack", symbol: "pack", decimalPlaces: 0 },
    "unit-kilo": { id: "unit-kilo", name: "Kilogram", symbol: "kg", decimalPlaces: 3 },
    "unit-liter": { id: "unit-liter", name: "Liter", symbol: "L", decimalPlaces: 3 }
  };
  return map[id];
}

function seedCategoryName(id: string): string {
  return ({ "cat-beverages": "Beverages", "cat-packaging": "Packaging", "cat-cleaning": "Cleaning", "cat-repair": "Repair parts", "cat-office": "Office supplies" } as Record<string, string>)[id];
}

function movement(id: string, productValue: Product, type: InventoryMovement["type"], quantityDelta: number, balanceAfter: number, reason: string, createdAt: string, actorName: string): InventoryMovement {
  return { id, productId: productValue.id, productName: productValue.name, productSku: productValue.sku, type, quantityDelta, balanceAfter, reason, actorName, createdAt };
}

export const demoState = globalThis.stockSignalDemoState ?? seedState();
if (process.env.NODE_ENV !== "production") globalThis.stockSignalDemoState = demoState;

export function listDemoProducts(filters: ProductFilters = {}): Product[] {
  let result = [...demoState.products];
  const query = filters.query?.trim().toLowerCase();
  if (query) result = result.filter((item) => [item.name, item.sku, item.description, item.categoryName].some((value) => value?.toLowerCase().includes(query)));
  if (filters.categoryId) result = result.filter((item) => item.categoryId === filters.categoryId);
  if (filters.archived === "only") result = result.filter((item) => item.status === "ARCHIVED");
  else if (filters.archived !== "include") result = result.filter((item) => item.status === "ACTIVE");
  if (filters.stockStatus && filters.stockStatus !== "all") {
    result = result.filter((item) => stockStatus(item).toLowerCase() === filters.stockStatus);
  }
  const sort = filters.sort ?? "name";
  const direction = filters.direction === "desc" ? -1 : 1;
  result.sort((a, b) => {
    const av = sort === "stock" ? a.currentStock : sort === "threshold" ? a.reorderThreshold : sort === "sku" ? a.sku : sort === "updated" ? a.updatedAt : a.name;
    const bv = sort === "stock" ? b.currentStock : sort === "threshold" ? b.reorderThreshold : sort === "sku" ? b.sku : sort === "updated" ? b.updatedAt : b.name;
    return (typeof av === "number" && typeof bv === "number" ? av - bv : String(av).localeCompare(String(bv))) * direction;
  });
  return result;
}

export function getDemoProduct(id: string): Product | null {
  return demoState.products.find((item) => item.id === id) ?? null;
}

export function createDemoProduct(input: ProductInput): Product {
  const normalized = normalizeSku(input.sku);
  if (demoState.products.some((item) => normalizeSku(item.sku) === normalized)) throw new AppError(409, "A product with this SKU already exists.", "DUPLICATE_SKU");
  const unit = demoState.units.find((item) => item.id === input.unitId);
  if (!unit) throw new AppError(400, "Unit of measure is invalid.");
  if (!hasAllowedPrecision(input.initialStock, unit.decimalPlaces) || !hasAllowedPrecision(input.reorderThreshold, unit.decimalPlaces)) {
    throw new AppError(400, `This unit supports at most ${unit.decimalPlaces} decimal places.`, "INVALID_PRECISION");
  }
  const category = input.categoryId ? demoState.categories.find((item) => item.id === input.categoryId) : null;
  if (input.categoryId && !category) throw new AppError(400, "Category is invalid.");
  const createdAt = new Date().toISOString();
  const productValue: Product = {
    id: `prod-${randomUUID()}`,
    name: input.name,
    sku: normalized,
    description: input.description || null,
    categoryId: category?.id ?? null,
    categoryName: category?.name ?? null,
    unitId: unit.id,
    unitName: unit.name,
    unitSymbol: unit.symbol,
    decimalPlaces: unit.decimalPlaces,
    currentStock: input.initialStock,
    reorderThreshold: input.reorderThreshold,
    status: "ACTIVE",
    version: 1,
    createdAt,
    updatedAt: createdAt,
    archivedAt: null
  };
  demoState.products.push(productValue);
  if (input.initialStock > 0) {
    demoState.movements.unshift(movement(`mov-${randomUUID()}`, productValue, "INITIAL_STOCK", input.initialStock, input.initialStock, "Initial stock", createdAt, "Demo Owner"));
  }
  return productValue;
}

export function updateDemoProduct(id: string, input: ProductUpdateInput): Product {
  const index = demoState.products.findIndex((item) => item.id === id);
  if (index < 0) throw new AppError(404, "Product not found.", "NOT_FOUND");
  const current = demoState.products[index];
  if (current.version !== input.version) throw new AppError(409, "This product changed after you opened it. Reload and try again.", "VERSION_CONFLICT");
  if (current.status === "ARCHIVED") throw new AppError(409, "Archived products cannot be edited.", "ARCHIVED_PRODUCT");
  const normalized = normalizeSku(input.sku);
  if (demoState.products.some((item) => item.id !== id && normalizeSku(item.sku) === normalized)) throw new AppError(409, "A product with this SKU already exists.", "DUPLICATE_SKU");
  const unit = demoState.units.find((item) => item.id === input.unitId);
  if (!unit) throw new AppError(400, "Unit of measure is invalid.");
  if (!hasAllowedPrecision(input.reorderThreshold, unit.decimalPlaces)) {
    throw new AppError(400, `This unit supports at most ${unit.decimalPlaces} decimal places.`, "INVALID_PRECISION");
  }
  if (current.unitId !== input.unitId && demoState.movements.some((item) => item.productId === id)) throw new AppError(409, "The unit cannot change after stock history exists.", "UNIT_LOCKED");
  const category = input.categoryId ? demoState.categories.find((item) => item.id === input.categoryId) : null;
  if (input.categoryId && !category) throw new AppError(400, "Category is invalid.");
  const updated = { ...current, name: input.name, sku: normalized, description: input.description || null, categoryId: category?.id ?? null, categoryName: category?.name ?? null, unitId: unit.id, unitName: unit.name, unitSymbol: unit.symbol, decimalPlaces: unit.decimalPlaces, reorderThreshold: input.reorderThreshold, version: current.version + 1, updatedAt: new Date().toISOString() };
  demoState.products[index] = updated;
  return updated;
}

export function archiveDemoProduct(id: string): Product {
  const productValue = getDemoProduct(id);
  if (!productValue) throw new AppError(404, "Product not found.", "NOT_FOUND");
  if (productValue.status === "ARCHIVED") return productValue;
  const updated = { ...productValue, status: "ARCHIVED" as const, archivedAt: new Date().toISOString(), updatedAt: new Date().toISOString(), version: productValue.version + 1 };
  demoState.products[demoState.products.findIndex((item) => item.id === id)] = updated;
  return updated;
}

export function adjustDemoStock(id: string, input: StockAdjustmentInput): InventoryMovement {
  const existingId = demoState.idempotency.get(input.idempotencyKey);
  if (existingId) return demoState.movements.find((item) => item.id === existingId)!;
  const productValue = getDemoProduct(id);
  if (!productValue) throw new AppError(404, "Product not found.", "NOT_FOUND");
  if (productValue.status === "ARCHIVED") throw new AppError(409, "Restore the product before changing stock.", "ARCHIVED_PRODUCT");
  if (productValue.version !== input.version) throw new AppError(409, "Stock changed after you opened this form. Reload and review the new balance.", "VERSION_CONFLICT");
  if (!hasAllowedPrecision(input.quantity, productValue.decimalPlaces)) {
    throw new AppError(400, `This unit supports at most ${productValue.decimalPlaces} decimal places.`, "INVALID_PRECISION");
  }
  const nextStock = calculateNextStock({ currentStock: productValue.currentStock, type: input.type, quantity: input.quantity, allowNegative: false });
  const delta = signedQuantity(input.type, input.quantity);
  const updated = { ...productValue, currentStock: nextStock, version: productValue.version + 1, updatedAt: new Date().toISOString() };
  demoState.products[demoState.products.findIndex((item) => item.id === id)] = updated;
  const created = movement(`mov-${randomUUID()}`, updated, input.type, delta, nextStock, input.reason, updated.updatedAt, "Demo Owner");
  created.notes = input.notes || null;
  demoState.movements.unshift(created);
  demoState.idempotency.set(input.idempotencyKey, created.id);
  return created;
}

export function listDemoMovements(productId?: string, type?: string): InventoryMovement[] {
  return demoState.movements.filter((item) => (!productId || item.productId === productId) && (!type || item.type === type));
}

export function createDemoCategory(input: CategoryInput): Category {
  const slug = input.name.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
  if (demoState.categories.some((item) => item.slug === slug)) throw new AppError(409, "A category with this name already exists.", "DUPLICATE_CATEGORY");
  const category = { id: `cat-${randomUUID()}`, name: input.name, slug, description: input.description || null };
  demoState.categories.push(category);
  return category;
}

export function listDemoCategories(): Category[] {
  return demoState.categories.map((category) => ({ ...category, productCount: demoState.products.filter((productValue) => productValue.categoryId === category.id && productValue.status === "ACTIVE").length })).sort((a, b) => a.name.localeCompare(b.name));
}

export function getDemoUnits(): UnitOfMeasure[] {
  return [...demoState.units];
}

export function getDemoDashboard(): DashboardSummary {
  const active = demoState.products.filter((item) => item.status === "ACTIVE");
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
  const currentMonth = demoState.movements.filter((item) => new Date(item.createdAt).getTime() >= startOfMonth);
  return {
    totalProducts: active.length,
    totalUnits: active.reduce((sum, item) => sum + item.currentStock, 0),
    lowStockProducts: active.filter((item) => stockStatus(item) === "LOW").length,
    outOfStockProducts: active.filter((item) => stockStatus(item) === "OUT").length,
    stockReceivedThisMonth: currentMonth.filter((item) => item.quantityDelta > 0).reduce((sum, item) => sum + item.quantityDelta, 0),
    stockRemovedThisMonth: Math.abs(currentMonth.filter((item) => item.quantityDelta < 0).reduce((sum, item) => sum + item.quantityDelta, 0)),
    recentMovements: demoState.movements.slice(0, 6),
    categoryBreakdown: demoState.categories.map((category) => ({ name: category.name, count: active.filter((item) => item.categoryId === category.id).length })).filter((item) => item.count > 0).sort((a, b) => b.count - a.count)
  };
}
