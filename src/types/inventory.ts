export type UserRole = "OWNER" | "INVENTORY_MANAGER" | "STAFF" | "VIEWER";
export type ProductStatus = "ACTIVE" | "ARCHIVED";
export type MovementType =
  | "INITIAL_STOCK"
  | "RECEIVED"
  | "SALE_OR_USAGE"
  | "DAMAGED"
  | "LOST"
  | "RETURNED"
  | "CORRECTION"
  | "MANUAL_ADJUSTMENT";

export type StockStatus = "HEALTHY" | "LOW" | "OUT" | "ARCHIVED";

export interface Category {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  productCount?: number;
}

export interface UnitOfMeasure {
  id: string;
  name: string;
  symbol: string;
  decimalPlaces: number;
}

export interface Product {
  id: string;
  name: string;
  sku: string;
  description?: string | null;
  categoryId?: string | null;
  categoryName?: string | null;
  unitId: string;
  unitName: string;
  unitSymbol: string;
  decimalPlaces: number;
  currentStock: number;
  reorderThreshold: number;
  status: ProductStatus;
  version: number;
  createdAt: string;
  updatedAt: string;
  archivedAt?: string | null;
}

export interface InventoryMovement {
  id: string;
  productId: string;
  productName: string;
  productSku: string;
  type: MovementType;
  quantityDelta: number;
  balanceAfter: number;
  reason: string;
  notes?: string | null;
  actorName?: string | null;
  createdAt: string;
}

export interface DashboardSummary {
  totalProducts: number;
  totalUnits: number;
  lowStockProducts: number;
  outOfStockProducts: number;
  stockReceivedThisMonth: number;
  stockRemovedThisMonth: number;
  recentMovements: InventoryMovement[];
  categoryBreakdown: Array<{ name: string; count: number }>;
}

export interface ProductFilters {
  query?: string;
  categoryId?: string;
  stockStatus?: "all" | "healthy" | "low" | "out";
  archived?: "exclude" | "include" | "only";
  sort?: "name" | "sku" | "stock" | "threshold" | "updated";
  direction?: "asc" | "desc";
}
