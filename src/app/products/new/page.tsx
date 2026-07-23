import { ProductForm } from "@/components/product-form";
import { getAppSession } from "@/server/authorization";
import { listCategories, listUnits } from "@/server/repositories/inventory-repository";

export const metadata = { title: "Add product" };

export default async function AddProductPage() {
  const session = await getAppSession();
  const [categories, units] = await Promise.all([listCategories(session), listUnits(session)]);
  return <div className="page"><div className="page-header"><div><h1 className="page-title">Add product</h1><p className="page-description">Create the product record and optionally record its initial stock.</p></div></div><ProductForm categories={categories} units={units} /></div>;
}
