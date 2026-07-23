import { stockStatus } from "@/domain/inventory";
import type { Product } from "@/types/inventory";

const labels = { HEALTHY: "Healthy", LOW: "Low stock", OUT: "Out of stock", ARCHIVED: "Archived" } as const;

export function StatusBadge({ product }: { product: Pick<Product, "currentStock" | "reorderThreshold" | "status"> }) {
  const status = stockStatus(product);
  return <span className={`badge badge-${status.toLowerCase()}`}>{labels[status]}</span>;
}
