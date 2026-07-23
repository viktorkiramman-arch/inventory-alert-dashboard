import { notFound } from "next/navigation";
import { ProductForm } from "@/components/product-form";
import { getAppSession } from "@/server/authorization";
import { getProduct, listCategories, listUnits } from "@/server/repositories/inventory-repository";

export const metadata = { title: "Edit product" };

export default async function EditProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await getAppSession();
  const [product, categories, units] = await Promise.all([getProduct(session, id), listCategories(session), listUnits(session)]);
  if (!product || product.status === "ARCHIVED") notFound();
  return <div className="page"><div className="page-header"><div><h1 className="page-title">Edit {product.name}</h1><p className="page-description">Update descriptive fields and the product-level low-stock threshold.</p></div></div><ProductForm categories={categories} units={units} product={product} /></div>;
}
