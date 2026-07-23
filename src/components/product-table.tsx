import Link from "next/link";
import { formatDate, formatQuantity } from "@/lib/format";
import type { Product } from "@/types/inventory";
import { EmptyState } from "./empty-state";
import { StatusBadge } from "./status-badge";

export function ProductTable({ products }: { products: Product[] }) {
  if (products.length === 0) return <EmptyState title="No products found" description="Clear the active filters or add a new product." actionHref="/products/new" actionLabel="Add product" />;
  return <div className="table-wrap"><table className="table">
    <thead><tr><th>Product</th><th>Category</th><th>Current stock</th><th>Threshold</th><th>Status</th><th>Last updated</th><th><span className="sr-only">Actions</span></th></tr></thead>
    <tbody>{products.map((product) => <tr key={product.id}>
      <td><Link className="product-name" href={`/products/${product.id}`}>{product.name}</Link><div className="product-meta">{product.sku}</div></td>
      <td>{product.categoryName ?? "Uncategorized"}</td>
      <td className="numeric"><strong>{formatQuantity(product.currentStock, product.decimalPlaces)}</strong> {product.unitSymbol}</td>
      <td className="numeric">{formatQuantity(product.reorderThreshold, product.decimalPlaces)} {product.unitSymbol}</td>
      <td><StatusBadge product={product} /></td>
      <td>{formatDate(product.updatedAt)}</td>
      <td><Link className="button button-secondary" href={`/products/${product.id}`}>View</Link></td>
    </tr>)}</tbody>
  </table></div>;
}
