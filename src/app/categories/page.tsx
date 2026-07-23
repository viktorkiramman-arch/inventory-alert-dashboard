import { CategoryForm } from "@/components/category-form";
import { getAppSession } from "@/server/authorization";
import { listCategories } from "@/server/repositories/inventory-repository";

export const metadata = { title: "Categories" };

export default async function CategoriesPage() {
  const session = await getAppSession();
  const categories = await listCategories(session);
  return <div className="page"><div className="page-header"><div><h1 className="page-title">Categories</h1><p className="page-description">Group products for faster filtering and clearer dashboard summaries.</p></div></div><div className="detail-grid"><section className="card"><div className="card-header"><h2 className="card-title">Active categories</h2></div><div className="table-wrap"><table className="table"><thead><tr><th>Name</th><th>Description</th><th>Products</th></tr></thead><tbody>{categories.map((category) => <tr key={category.id}><td><strong>{category.name}</strong></td><td>{category.description || "—"}</td><td>{category.productCount ?? 0}</td></tr>)}</tbody></table></div></section><CategoryForm /></div></div>;
}
