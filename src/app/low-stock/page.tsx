import Link from "next/link";
import { ProductTable } from "@/components/product-table";
import { stockStatus } from "@/domain/inventory";
import { getAppSession } from "@/server/authorization";
import { listProducts } from "@/server/repositories/inventory-repository";

export const metadata = { title: "Low stock" };

export default async function LowStockPage() {
  const session = await getAppSession();
  const products = (await listProducts(session)).filter((product) => ["LOW", "OUT"].includes(stockStatus(product))).sort((a, b) => a.currentStock - b.currentStock);
  return <div className="page"><div className="page-header"><div><h1 className="page-title">Low-stock queue</h1><p className="page-description">Products at or below their reorder threshold, with out-of-stock items shown first.</p></div><div className="actions"><Link className="button button-secondary" href="/products">All products</Link></div></div><section className="card"><ProductTable products={products} /></section></div>;
}
