import Link from "next/link";
import { EmptyState } from "@/components/empty-state";
import { MetricCard } from "@/components/metric-card";
import { MovementList } from "@/components/movement-list";
import { StatusBadge } from "@/components/status-badge";
import { stockStatus } from "@/domain/inventory";
import { formatQuantity } from "@/lib/format";
import { getAppSession } from "@/server/authorization";
import { getDashboard, listProducts } from "@/server/repositories/inventory-repository";

export default async function DashboardPage() {
  const demoMode = process.env.DEMO_MODE === "true";
  const databaseName = process.env.DATABASE_URL?.startsWith("postgres") ? "PostgreSQL" : "SQLite";
  const session = await getAppSession();
  const [summary, products] = await Promise.all([getDashboard(session), listProducts(session)]);
  const alerts = products.filter((product) => ["LOW", "OUT"].includes(stockStatus(product))).sort((a, b) => a.currentStock - b.currentStock);
  const maxCategory = Math.max(...summary.categoryBreakdown.map((item) => item.count), 1);
  return <div className="page">
    <div className="page-header"><div><div className="kicker">{session.businessName}</div><h1 className="page-title">Inventory overview</h1><p className="page-description">Current stock health, recent movement activity, and items that need attention.</p></div><div className="actions"><Link className="button button-secondary" href="/history">View history</Link><Link className="button button-primary" href="/products/new">Add product</Link></div></div>
    <div className="metric-grid">
      <MetricCard label="Total products" value={summary.totalProducts} note="Active products in this location" />
      <MetricCard label="Units in stock" value={formatQuantity(summary.totalUnits, 3)} note="Sum across all active products" />
      <MetricCard label="Low stock" value={summary.lowStockProducts} note="At or below reorder threshold" />
      <MetricCard label="Out of stock" value={summary.outOfStockProducts} note="Products with zero available units" />
    </div>
    <div className="dashboard-grid">
      <div className="stack">
        <section className="card"><div className="card-header"><h2 className="card-title">Stock alerts</h2><Link href="/low-stock">View all</Link></div><div className="card-body">{alerts.length ? <div className="alert-list">{alerts.slice(0, 5).map((product) => <Link href={`/products/${product.id}`} key={product.id} className="alert-row"><div><strong>{product.name}</strong><span>{formatQuantity(product.currentStock, product.decimalPlaces)} {product.unitSymbol} remaining · threshold {formatQuantity(product.reorderThreshold, product.decimalPlaces)}</span></div><StatusBadge product={product} /></Link>)}</div> : <EmptyState title="Inventory is healthy" description="No active product is at or below its low-stock threshold." />}</div></section>
        <section className="card"><div className="card-header"><h2 className="card-title">Recent adjustments</h2><Link href="/history">Full history</Link></div><div className="card-body"><MovementList movements={summary.recentMovements} compact /></div></section>
      </div>
      <div className="stack">
        <section className="card"><div className="card-header"><h2 className="card-title">This month</h2></div><div className="card-body definition-grid"><div className="definition"><dt>Stock received</dt><dd className="positive">+{formatQuantity(summary.stockReceivedThisMonth, 3)}</dd></div><div className="definition"><dt>Stock removed</dt><dd className="negative">−{formatQuantity(summary.stockRemovedThisMonth, 3)}</dd></div></div></section>
        <section className="card"><div className="card-header"><h2 className="card-title">Products by category</h2></div><div className="card-body category-bar">{summary.categoryBreakdown.map((item) => <div className="category-row" key={item.name}><span>{item.name}</span><div className="bar-track"><div className="bar-fill" style={{ width: `${Math.max(8, item.count / maxCategory * 100)}%` }} /></div><strong>{item.count}</strong></div>)}</div></section>
        <section className="card"><div className="card-body"><div className="notice notice-info">{demoMode ? <><strong>In-memory demo mode is active.</strong> Changes persist only during this server session.</> : <><strong>{databaseName} persistence is active.</strong> Inventory changes and audit history are stored in the configured local database.</>}</div></div></section>
      </div>
    </div>
  </div>;
}
