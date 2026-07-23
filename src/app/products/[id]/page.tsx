import Link from "next/link";
import { notFound } from "next/navigation";
import { ArchiveButton } from "@/components/archive-button";
import { MovementList } from "@/components/movement-list";
import { StatusBadge } from "@/components/status-badge";
import { formatDate, formatQuantity } from "@/lib/format";
import { getAppSession } from "@/server/authorization";
import { getProduct, listMovements } from "@/server/repositories/inventory-repository";

export default async function ProductDetailPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { id } = await params;
  const query = await searchParams;
  const session = await getAppSession();
  const [product, movements] = await Promise.all([getProduct(session, id), listMovements(session, id)]);
  if (!product) notFound();
  return <div className="page">
    <div className="page-header"><div><div className="kicker">{product.sku}</div><h1 className="page-title">{product.name}</h1><p className="page-description">{product.description || "No description provided."}</p></div><div className="actions">{product.status === "ACTIVE" ? <><Link className="button button-secondary" href={`/products/${id}/edit`}>Edit</Link><Link className="button button-primary" href={`/products/${id}/adjust`}>Adjust stock</Link></> : null}</div></div>
    {query.adjusted ? <div className="notice notice-success" style={{ marginBottom: 20 }}>Stock movement recorded successfully.</div> : null}
    <div className="detail-grid">
      <div className="stack">
        <section className="card"><div className="card-header"><h2 className="card-title">Inventory history</h2><Link href="/history">All movements</Link></div><div className="card-body"><MovementList movements={movements} /></div></section>
      </div>
      <div className="stack">
        <section className="stock-panel"><div className="metric-label">Current stock</div><div className="stock-number">{formatQuantity(product.currentStock, product.decimalPlaces)} <span style={{ fontSize: 18 }}>{product.unitSymbol}</span></div><StatusBadge product={product} /><div className="hint">Low-stock threshold: {formatQuantity(product.reorderThreshold, product.decimalPlaces)} {product.unitSymbol}</div></section>
        <section className="card"><div className="card-header"><h2 className="card-title">Product details</h2></div><div className="card-body definition-grid"><div className="definition"><dt>Category</dt><dd>{product.categoryName ?? "Uncategorized"}</dd></div><div className="definition"><dt>Unit</dt><dd>{product.unitName}</dd></div><div className="definition"><dt>Created</dt><dd>{formatDate(product.createdAt)}</dd></div><div className="definition"><dt>Updated</dt><dd>{formatDate(product.updatedAt, true)}</dd></div></div></section>
        {product.status === "ACTIVE" ? <section className="card"><div className="card-header"><h2 className="card-title">Archive product</h2></div><div className="card-body"><p className="page-description" style={{ marginTop: 0 }}>Archiving keeps the SKU and all movement history but blocks future stock changes.</p><ArchiveButton productId={product.id} productName={product.name} /></div></section> : <section className="card"><div className="card-body"><div className="notice notice-info">This product is archived. Its SKU and history remain reserved.</div></div></section>}
      </div>
    </div>
  </div>;
}
