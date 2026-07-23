import { notFound } from "next/navigation";
import { StockAdjustmentForm } from "@/components/stock-adjustment-form";
import { formatQuantity } from "@/lib/format";
import { getAppSession } from "@/server/authorization";
import { getProduct } from "@/server/repositories/inventory-repository";

export const metadata = { title: "Adjust stock" };

export default async function AdjustStockPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await getAppSession();
  const product = await getProduct(session, id);
  if (!product || product.status === "ARCHIVED") notFound();
  return <div className="page"><div className="page-header"><div><div className="kicker">{product.sku}</div><h1 className="page-title">Adjust {product.name}</h1><p className="page-description">Current stock: {formatQuantity(product.currentStock, product.decimalPlaces)} {product.unitSymbol}. The submitted movement becomes permanent history.</p></div></div><StockAdjustmentForm product={product} /></div>;
}
