import { z } from "zod";

export const productInputSchema = z.object({
  name: z.string().trim().min(2, "Product name must contain at least 2 characters.").max(120),
  sku: z.string().trim().min(2).max(64).regex(/^[A-Za-z0-9][A-Za-z0-9._ -]*$/, "SKU contains unsupported characters."),
  description: z.string().trim().max(500).optional().or(z.literal("")),
  categoryId: z.string().trim().optional().or(z.literal("")),
  unitId: z.string().trim().min(1, "Choose a unit of measure."),
  reorderThreshold: z.number().min(0).max(999999999).multipleOf(0.001),
  initialStock: z.number().min(0).max(999999999).multipleOf(0.001).default(0)
}).strict();

export const productUpdateSchema = productInputSchema.omit({ initialStock: true }).extend({
  version: z.number().int().positive()
});

const signedAdjustmentTypes = new Set(["CORRECTION", "MANUAL_ADJUSTMENT"]);

export const stockAdjustmentSchema = z.object({
  type: z.enum(["RECEIVED", "SALE_OR_USAGE", "DAMAGED", "LOST", "RETURNED", "CORRECTION", "MANUAL_ADJUSTMENT"]),
  quantity: z.number().refine((value) => value !== 0, "Quantity cannot be zero.").refine((value) => Math.abs(value) <= 999999999, "Quantity is too large.").multipleOf(0.001),
  reason: z.string().trim().min(3, "Give a specific reason.").max(120),
  notes: z.string().trim().max(500).optional().or(z.literal("")),
  version: z.number().int().positive(),
  idempotencyKey: z.string().uuid()
}).strict().superRefine((input, context) => {
  if (!signedAdjustmentTypes.has(input.type) && input.quantity <= 0) {
    context.addIssue({
      code: "custom",
      path: ["quantity"],
      message: "Quantity must be greater than zero for this movement type."
    });
  }
});

export const categoryInputSchema = z.object({
  name: z.string().trim().min(2).max(80).regex(/^[A-Za-z0-9][A-Za-z0-9 &'()./-]*$/, "Category name contains unsupported characters."),
  description: z.string().trim().max(240).optional().or(z.literal(""))
}).strict();

export const productFiltersSchema = z.object({
  query: z.string().trim().max(120).optional(),
  categoryId: z.string().trim().max(100).optional(),
  stockStatus: z.enum(["all", "healthy", "low", "out"]).optional(),
  archived: z.enum(["exclude", "include", "only"]).optional(),
  sort: z.enum(["name", "sku", "stock", "threshold", "updated"]).optional(),
  direction: z.enum(["asc", "desc"]).optional()
}).strict();

export const movementTypeFilterSchema = z.enum([
  "INITIAL_STOCK",
  "RECEIVED",
  "SALE_OR_USAGE",
  "DAMAGED",
  "LOST",
  "RETURNED",
  "CORRECTION",
  "MANUAL_ADJUSTMENT"
]).optional();

export type ProductInput = z.infer<typeof productInputSchema>;
export type ProductUpdateInput = z.infer<typeof productUpdateSchema>;
export type StockAdjustmentInput = z.infer<typeof stockAdjustmentSchema>;
export type CategoryInput = z.infer<typeof categoryInputSchema>;
