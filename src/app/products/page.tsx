import Link from "next/link";
import { ProductTable } from "@/components/product-table";
import { productFiltersSchema } from "@/domain/validation";
import { getAppSession } from "@/server/authorization";
import { listCategories, listProducts } from "@/server/repositories/inventory-repository";
import type { ProductFilters } from "@/types/inventory";

export const metadata = { title: "Products" };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const value = (input: string | string[] | undefined) => Array.isArray(input) ? input[0] : input;

export default async function ProductsPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const filters: ProductFilters = productFiltersSchema.catch({}).parse({
    query: value(params.query),
    categoryId: value(params.categoryId),
    stockStatus: value(params.stockStatus),
    archived: value(params.archived),
    sort: value(params.sort),
    direction: value(params.direction)
  });
  filters.stockStatus ??= "all";
  filters.archived ??= "exclude";
  filters.sort ??= "name";
  filters.direction ??= "asc";
  const session = await getAppSession();
  const [products, categories] = await Promise.all([listProducts(session, filters), listCategories(session)]);
  return <div className="page">
    <div className="page-header"><div><h1 className="page-title">Products</h1><p className="page-description">Search products, review stock status, and open a product to record inventory changes.</p></div><div className="actions"><Link className="button button-primary" href="/products/new">Add product</Link></div></div>
    <section className="card">
      <form className="filters" action="/products">
        <div><label className="sr-only" htmlFor="product-search">Search products</label><input id="product-search" className="input" type="search" name="query" defaultValue={filters.query} placeholder="Name, SKU, category, or description" /></div>
        <select className="select" name="categoryId" defaultValue={filters.categoryId ?? ""} aria-label="Filter by category"><option value="">All categories</option>{categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select>
        <select className="select" name="stockStatus" defaultValue={filters.stockStatus} aria-label="Filter by stock status"><option value="all">All stock states</option><option value="healthy">Healthy</option><option value="low">Low stock</option><option value="out">Out of stock</option></select>
        <select className="select" name="archived" defaultValue={filters.archived} aria-label="Filter archived products"><option value="exclude">Active only</option><option value="include">Include archived</option><option value="only">Archived only</option></select>
        <select className="select" name="sort" defaultValue={filters.sort} aria-label="Sort products"><option value="name">Sort: Name</option><option value="sku">Sort: SKU</option><option value="stock">Sort: Current stock</option><option value="threshold">Sort: Threshold</option><option value="updated">Sort: Last updated</option></select>
        <div className="filter-actions"><button className="button button-primary" type="submit">Search</button><Link className="button button-secondary" href="/products">Reset</Link></div>
      </form>
      <ProductTable products={products} />
    </section>
  </div>;
}
