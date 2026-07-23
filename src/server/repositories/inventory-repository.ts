import { calculateNextStock, hasAllowedPrecision, normalizeSku, signedQuantity, stockStatus } from "@/domain/inventory";
import type { CategoryInput, ProductInput, ProductUpdateInput, StockAdjustmentInput } from "@/domain/validation";
import { AppError } from "@/lib/http";
import { isPostgresDatabase, prisma } from "@/server/db";
import type { Prisma } from "@/generated/prisma-sqlite/client";
import {
  adjustDemoStock,
  archiveDemoProduct,
  createDemoCategory,
  createDemoProduct,
  getDemoDashboard,
  getDemoProduct,
  getDemoUnits,
  listDemoCategories,
  listDemoMovements,
  listDemoProducts,
  updateDemoProduct
} from "@/server/demo-store";
import type { AppSession } from "@/server/authorization";
import type { Category, DashboardSummary, InventoryMovement, Product, ProductFilters, UnitOfMeasure } from "@/types/inventory";

const demoMode = () => process.env.DEMO_MODE === "true";
const n = (value: { toString(): string } | number): number => Number(value.toString());
type ProductRow = Prisma.ProductGetPayload<{ include: { category: true; unit: true } }>;
type MovementRow = Prisma.InventoryMovementGetPayload<{ include: { product: true; actor: true } }>;

function isUniqueConstraintError(error: unknown): boolean {
  return typeof error === "object" && error !== null && "code" in error && error.code === "P2002";
}

function ensurePrecision(value: number, decimalPlaces: number, field: string): void {
  if (!hasAllowedPrecision(value, decimalPlaces)) {
    throw new AppError(400, `${field} supports at most ${decimalPlaces} decimal place${decimalPlaces === 1 ? "" : "s"}.`, "INVALID_PRECISION");
  }
}

function alertSeverity(stock: number, threshold: number): "LOW" | "MEDIUM" | "HIGH" | "CRITICAL" {
  if (stock <= 0) return "CRITICAL";
  if (threshold <= 0 || stock > threshold * 0.75) return "LOW";
  if (stock > threshold * 0.5) return "MEDIUM";
  if (stock > threshold * 0.25) return "HIGH";
  return "CRITICAL";
}

async function reconcileAlert(
  tx: Prisma.TransactionClient,
  product: { id: string; businessId: string; status: "ACTIVE" | "ARCHIVED"; currentStock: { toString(): string } | number; reorderThreshold: { toString(): string } | number }
): Promise<void> {
  const currentStock = n(product.currentStock);
  const threshold = n(product.reorderThreshold);
  const activeAlert = await tx.inventoryAlert.findFirst({
    where: { businessId: product.businessId, productId: product.id, status: { in: ["OPEN", "ACKNOWLEDGED"] } },
    orderBy: { createdAt: "desc" }
  });
  const requiresAlert = product.status === "ACTIVE" && currentStock <= threshold;

  if (!requiresAlert) {
    if (activeAlert) {
      await tx.inventoryAlert.updateMany({
        where: { businessId: product.businessId, productId: product.id, status: { in: ["OPEN", "ACKNOWLEDGED"] } },
        data: { status: "RESOLVED", resolvedAt: new Date() }
      });
    }
    return;
  }

  const data = {
    severity: alertSeverity(currentStock, threshold),
    thresholdValue: threshold,
    stockValue: currentStock
  };

  if (activeAlert) {
    await tx.inventoryAlert.update({ where: { id: activeAlert.id }, data });
  } else {
    await tx.inventoryAlert.create({
      data: {
        businessId: product.businessId,
        productId: product.id,
        ...data
      }
    });
  }
}

function mapProduct(row: ProductRow): Product {
  return {
    id: row.id,
    name: row.name,
    sku: row.sku,
    description: row.description,
    categoryId: row.categoryId,
    categoryName: row.category?.name ?? null,
    unitId: row.unitId,
    unitName: row.unit.name,
    unitSymbol: row.unit.symbol,
    decimalPlaces: row.unit.decimalPlaces,
    currentStock: n(row.currentStock),
    reorderThreshold: n(row.reorderThreshold),
    status: row.status,
    version: row.version,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    archivedAt: row.archivedAt?.toISOString() ?? null
  };
}

function mapMovement(row: MovementRow): InventoryMovement {
  return {
    id: row.id,
    productId: row.productId,
    productName: row.product.name,
    productSku: row.product.sku,
    type: row.type,
    quantityDelta: n(row.quantityDelta),
    balanceAfter: n(row.balanceAfter),
    reason: row.reason,
    notes: row.notes,
    actorName: row.actor?.name ?? null,
    createdAt: row.createdAt.toISOString()
  };
}

export async function listProducts(session: AppSession, filters: ProductFilters = {}): Promise<Product[]> {
  if (demoMode()) return listDemoProducts(filters);
  const queryFilter = filters.query
    ? {
        OR: [
          { name: { contains: filters.query, ...(isPostgresDatabase() ? { mode: "insensitive" as const } : {}) } },
          { sku: { contains: filters.query, ...(isPostgresDatabase() ? { mode: "insensitive" as const } : {}) } },
          { description: { contains: filters.query, ...(isPostgresDatabase() ? { mode: "insensitive" as const } : {}) } },
          { category: { is: { name: { contains: filters.query, ...(isPostgresDatabase() ? { mode: "insensitive" as const } : {}) } } } }
        ]
      }
    : {};
  const rows = await prisma.product.findMany({
    where: {
      businessId: session.businessId,
      ...queryFilter,
      ...(filters.categoryId ? { categoryId: filters.categoryId } : {}),
      ...(filters.archived === "only" ? { status: "ARCHIVED" } : filters.archived === "include" ? {} : { status: "ACTIVE" })
    },
    include: { category: true, unit: true },
    orderBy: filters.sort === "sku" ? { sku: filters.direction ?? "asc" } : filters.sort === "stock" ? { currentStock: filters.direction ?? "asc" } : filters.sort === "threshold" ? { reorderThreshold: filters.direction ?? "asc" } : filters.sort === "updated" ? { updatedAt: filters.direction ?? "desc" } : { name: filters.direction ?? "asc" }
  });
  let products = rows.map(mapProduct);
  if (filters.stockStatus && filters.stockStatus !== "all") products = products.filter((item) => stockStatus(item).toLowerCase() === filters.stockStatus);
  return products;
}

export async function getProduct(session: AppSession, id: string): Promise<Product | null> {
  if (demoMode()) return getDemoProduct(id);
  const row = await prisma.product.findFirst({ where: { id, businessId: session.businessId }, include: { category: true, unit: true } });
  return row ? mapProduct(row) : null;
}

export async function createProduct(session: AppSession, input: ProductInput): Promise<Product> {
  if (demoMode()) return createDemoProduct(input);
  const normalizedSku = normalizeSku(input.sku);
  try {
    const createdId = await prisma.$transaction(async (tx) => {
      const unit = await tx.unitOfMeasure.findFirst({ where: { id: input.unitId, businessId: session.businessId, archivedAt: null } });
      if (!unit) throw new AppError(400, "Unit of measure is invalid.");
      ensurePrecision(input.initialStock, unit.decimalPlaces, "Initial stock");
      ensurePrecision(input.reorderThreshold, unit.decimalPlaces, "Low-stock threshold");
      if (input.categoryId) {
        const category = await tx.productCategory.findFirst({ where: { id: input.categoryId, businessId: session.businessId, archivedAt: null } });
        if (!category) throw new AppError(400, "Category is invalid.");
      }
      const product = await tx.product.create({ data: {
        businessId: session.businessId,
        name: input.name,
        sku: normalizedSku,
        normalizedSku,
        description: input.description || null,
        categoryId: input.categoryId || null,
        unitId: input.unitId,
        currentStock: input.initialStock,
        reorderThreshold: input.reorderThreshold
      } });
      if (input.initialStock > 0) {
        await tx.inventoryMovement.create({ data: {
          businessId: session.businessId,
          productId: product.id,
          actorUserId: session.userId,
          type: "INITIAL_STOCK",
          quantityDelta: input.initialStock,
          balanceAfter: input.initialStock,
          reason: "Initial stock"
        } });
      }
      await reconcileAlert(tx, product);
      await tx.auditLog.create({ data: { businessId: session.businessId, actorUserId: session.userId, action: "PRODUCT_CREATED", entityType: "Product", entityId: product.id, nextValue: { name: product.name, sku: product.sku, stock: input.initialStock } } });
      return product.id;
    });
    return (await getProduct(session, createdId))!;
  } catch (error: unknown) {
    if (isUniqueConstraintError(error)) throw new AppError(409, "A product with this SKU already exists.", "DUPLICATE_SKU");
    throw error;
  }
}

export async function updateProduct(session: AppSession, id: string, input: ProductUpdateInput): Promise<Product> {
  if (demoMode()) return updateDemoProduct(id, input);
  const normalizedSku = normalizeSku(input.sku);
  try {
    await prisma.$transaction(async (tx) => {
      const current = await tx.product.findFirst({ where: { id, businessId: session.businessId } });
      if (!current) throw new AppError(404, "Product not found.", "NOT_FOUND");
      if (current.status === "ARCHIVED") throw new AppError(409, "Archived products cannot be edited.", "ARCHIVED_PRODUCT");
      const unit = await tx.unitOfMeasure.findFirst({ where: { id: input.unitId, businessId: session.businessId, archivedAt: null } });
      if (!unit) throw new AppError(400, "Unit of measure is invalid.");
      ensurePrecision(input.reorderThreshold, unit.decimalPlaces, "Low-stock threshold");
      if (input.categoryId) {
        const category = await tx.productCategory.findFirst({ where: { id: input.categoryId, businessId: session.businessId, archivedAt: null } });
        if (!category) throw new AppError(400, "Category is invalid.");
      }
      if (current.unitId !== input.unitId) {
        const movementCount = await tx.inventoryMovement.count({ where: { businessId: session.businessId, productId: id } });
        if (movementCount > 0) throw new AppError(409, "The unit cannot change after stock history exists.", "UNIT_LOCKED");
      }
      const result = await tx.product.updateMany({
        where: { id, businessId: session.businessId, version: input.version, status: "ACTIVE" },
        data: { name: input.name, sku: normalizedSku, normalizedSku, description: input.description || null, categoryId: input.categoryId || null, unitId: input.unitId, reorderThreshold: input.reorderThreshold, version: { increment: 1 } }
      });
      if (result.count === 0) throw new AppError(409, "This product changed after you opened it. Reload and try again.", "VERSION_CONFLICT");
      const updated = await tx.product.findFirstOrThrow({ where: { id, businessId: session.businessId } });
      await reconcileAlert(tx, updated);
      await tx.auditLog.create({ data: { businessId: session.businessId, actorUserId: session.userId, action: "PRODUCT_UPDATED", entityType: "Product", entityId: id, previousValue: { name: current.name, sku: current.sku, threshold: n(current.reorderThreshold) }, nextValue: { name: input.name, sku: normalizedSku, threshold: input.reorderThreshold } } });
    });
    return (await getProduct(session, id))!;
  } catch (error: unknown) {
    if (isUniqueConstraintError(error)) throw new AppError(409, "A product with this SKU already exists.", "DUPLICATE_SKU");
    throw error;
  }
}

export async function archiveProduct(session: AppSession, id: string): Promise<Product> {
  if (demoMode()) return archiveDemoProduct(id);
  const current = await getProduct(session, id);
  if (!current) throw new AppError(404, "Product not found.", "NOT_FOUND");
  if (current.status === "ARCHIVED") return current;
  await prisma.$transaction(async (tx) => {
    const result = await tx.product.updateMany({
      where: { id, businessId: session.businessId, status: "ACTIVE" },
      data: { status: "ARCHIVED", archivedAt: new Date(), version: { increment: 1 } }
    });
    if (result.count === 0) throw new AppError(409, "The product changed before it could be archived.", "VERSION_CONFLICT");
    const archived = await tx.product.findFirstOrThrow({ where: { id, businessId: session.businessId } });
    await reconcileAlert(tx, archived);
    await tx.auditLog.create({ data: { businessId: session.businessId, actorUserId: session.userId, action: "PRODUCT_ARCHIVED", entityType: "Product", entityId: id } });
  });
  return (await getProduct(session, id))!;
}

export async function adjustStock(session: AppSession, id: string, input: StockAdjustmentInput): Promise<InventoryMovement> {
  if (demoMode()) return adjustDemoStock(id, input);
  try {
    return await prisma.$transaction(async (tx) => {
      const duplicate = await tx.inventoryMovement.findFirst({ where: { businessId: session.businessId, idempotencyKey: input.idempotencyKey }, include: { product: true, actor: true } });
      if (duplicate) return mapMovement(duplicate);
      const product = await tx.product.findFirst({ where: { id, businessId: session.businessId }, include: { business: true, unit: true } });
      if (!product) throw new AppError(404, "Product not found.", "NOT_FOUND");
      if (product.status === "ARCHIVED") throw new AppError(409, "Restore the product before changing stock.", "ARCHIVED_PRODUCT");
      ensurePrecision(input.quantity, product.unit.decimalPlaces, "Quantity");
      const currentStock = n(product.currentStock);
      const nextStock = calculateNextStock({ currentStock, type: input.type, quantity: input.quantity, allowNegative: product.business.allowNegative });
      const delta = signedQuantity(input.type, input.quantity);
      const update = await tx.product.updateMany({ where: { id, businessId: session.businessId, version: input.version, status: "ACTIVE" }, data: { currentStock: nextStock, version: { increment: 1 } } });
      if (update.count === 0) throw new AppError(409, "Stock changed after you opened this form. Reload and review the new balance.", "VERSION_CONFLICT");
      const movement = await tx.inventoryMovement.create({ data: { businessId: session.businessId, productId: id, actorUserId: session.userId, type: input.type, quantityDelta: delta, balanceAfter: nextStock, reason: input.reason, notes: input.notes || null, idempotencyKey: input.idempotencyKey }, include: { product: true, actor: true } });
      const updated = await tx.product.findFirstOrThrow({ where: { id, businessId: session.businessId } });
      await reconcileAlert(tx, updated);
      await tx.auditLog.create({ data: { businessId: session.businessId, actorUserId: session.userId, action: "STOCK_ADJUSTED", entityType: "Product", entityId: id, previousValue: { stock: currentStock }, nextValue: { stock: nextStock, movementId: movement.id } } });
      return mapMovement(movement);
    }, { isolationLevel: "Serializable" });
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      const duplicate = await prisma.inventoryMovement.findFirst({
        where: { businessId: session.businessId, idempotencyKey: input.idempotencyKey },
        include: { product: true, actor: true }
      });
      if (duplicate) return mapMovement(duplicate);
    }
    throw error;
  }
}

export async function listMovements(session: AppSession, productId?: string, type?: string): Promise<InventoryMovement[]> {
  if (demoMode()) return listDemoMovements(productId, type);
  const rows = await prisma.inventoryMovement.findMany({ where: { businessId: session.businessId, ...(productId ? { productId } : {}), ...(type ? { type: type as InventoryMovement["type"] } : {}) }, include: { product: true, actor: true }, orderBy: { createdAt: "desc" }, take: 200 });
  return rows.map(mapMovement);
}

export async function listCategories(session: AppSession): Promise<Category[]> {
  if (demoMode()) return listDemoCategories();
  const rows = await prisma.productCategory.findMany({ where: { businessId: session.businessId, archivedAt: null }, include: { _count: { select: { products: { where: { status: "ACTIVE" } } } } }, orderBy: { name: "asc" } });
  return rows.map((row) => ({ id: row.id, name: row.name, slug: row.slug, description: row.description, productCount: row._count.products }));
}

export async function createCategory(session: AppSession, input: CategoryInput): Promise<Category> {
  if (demoMode()) return createDemoCategory(input);
  const slug = input.name.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
  try {
    const row = await prisma.$transaction(async (tx) => {
      const created = await tx.productCategory.create({ data: { businessId: session.businessId, name: input.name, slug, description: input.description || null } });
      await tx.auditLog.create({ data: { businessId: session.businessId, actorUserId: session.userId, action: "CATEGORY_CREATED", entityType: "ProductCategory", entityId: created.id, nextValue: { name: created.name, slug: created.slug } } });
      return created;
    });
    return { id: row.id, name: row.name, slug: row.slug, description: row.description, productCount: 0 };
  } catch (error: unknown) {
    if (isUniqueConstraintError(error)) throw new AppError(409, "A category with this name already exists.", "DUPLICATE_CATEGORY");
    throw error;
  }
}

export async function listUnits(session: AppSession): Promise<UnitOfMeasure[]> {
  if (demoMode()) return getDemoUnits();
  const rows = await prisma.unitOfMeasure.findMany({ where: { businessId: session.businessId, archivedAt: null }, orderBy: { name: "asc" } });
  return rows.map((row) => ({ id: row.id, name: row.name, symbol: row.symbol, decimalPlaces: row.decimalPlaces }));
}

export async function getDashboard(session: AppSession): Promise<DashboardSummary> {
  if (demoMode()) return getDemoDashboard();
  const start = new Date();
  start.setDate(1);
  start.setHours(0, 0, 0, 0);
  const [products, recentMovements, categories, monthMovements] = await Promise.all([
    listProducts(session, { archived: "exclude" }),
    listMovements(session),
    listCategories(session),
    prisma.inventoryMovement.findMany({
      where: { businessId: session.businessId, createdAt: { gte: start } },
      select: { quantityDelta: true }
    })
  ]);
  const received = monthMovements.filter((item) => n(item.quantityDelta) > 0).reduce((sum, item) => sum + n(item.quantityDelta), 0);
  const removed = monthMovements.filter((item) => n(item.quantityDelta) < 0).reduce((sum, item) => sum + n(item.quantityDelta), 0);
  return {
    totalProducts: products.length,
    totalUnits: products.reduce((sum, item) => sum + item.currentStock, 0),
    lowStockProducts: products.filter((item) => stockStatus(item) === "LOW").length,
    outOfStockProducts: products.filter((item) => stockStatus(item) === "OUT").length,
    stockReceivedThisMonth: received,
    stockRemovedThisMonth: Math.abs(removed),
    recentMovements: recentMovements.slice(0, 6),
    categoryBreakdown: categories.map((category) => ({ name: category.name, count: products.filter((item) => item.categoryId === category.id).length })).filter((item) => item.count > 0).sort((a, b) => b.count - a.count)
  };
}
