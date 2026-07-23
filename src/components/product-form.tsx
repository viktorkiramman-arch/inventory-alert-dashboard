"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm, type Resolver } from "react-hook-form";
import { productInputSchema, productUpdateSchema } from "@/domain/validation";
import type { Category, Product, UnitOfMeasure } from "@/types/inventory";

type ProductFormValues = {
  name: string;
  sku: string;
  description?: string;
  categoryId?: string;
  unitId: string;
  reorderThreshold: number;
  initialStock?: number;
  version?: number;
};

export function ProductForm({ categories, units, product }: { categories: Category[]; units: UnitOfMeasure[]; product?: Product }) {
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(null);
  const editing = Boolean(product);
  const form = useForm<ProductFormValues>({
    resolver: zodResolver(editing ? productUpdateSchema : productInputSchema) as Resolver<ProductFormValues>,
    defaultValues: product ? {
      name: product.name,
      sku: product.sku,
      description: product.description ?? "",
      categoryId: product.categoryId ?? "",
      unitId: product.unitId,
      reorderThreshold: product.reorderThreshold,
      version: product.version
    } : {
      name: "",
      sku: "",
      description: "",
      categoryId: "",
      unitId: units[0]?.id ?? "",
      reorderThreshold: 5,
      initialStock: 0
    }
  });

  async function submit(values: ProductFormValues) {
    setServerError(null);
    try {
      const payload = editing ? productUpdateSchema.parse(values) : productInputSchema.parse(values);
      const response = await fetch(editing ? `/api/products/${product!.id}` : "/api/products", {
        method: editing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) {
        setServerError(body.error ?? "The product could not be saved.");
        return;
      }
      router.push(`/products/${body.data.id}`);
      router.refresh();
    } catch {
      setServerError("The product could not be saved. Check the local server and try again.");
    }
  }

  const errorFor = (name: string) => {
    const error = (form.formState.errors as Record<string, { message?: string }>)[name];
    return error?.message ? <div className="field-error">{error.message}</div> : null;
  };

  return <form className="card" onSubmit={form.handleSubmit(submit)} noValidate>
    <div className="card-header"><h2 className="card-title">{editing ? "Product information" : "New product"}</h2></div>
    <div className="card-body form-grid">
      {serverError ? <div className="notice notice-error form-field full" role="alert">{serverError}</div> : null}
      <div className="form-field"><label className="label" htmlFor="name">Product name</label><input id="name" className="input" autoComplete="off" {...form.register("name")} />{errorFor("name")}</div>
      <div className="form-field"><label className="label" htmlFor="sku">SKU</label><input id="sku" className="input" autoComplete="off" {...form.register("sku")} /><div className="hint">SKUs are normalized to uppercase and remain reserved after archiving.</div>{errorFor("sku")}</div>
      <div className="form-field"><label className="label" htmlFor="categoryId">Category</label><select id="categoryId" className="select" {...form.register("categoryId")}><option value="">Uncategorized</option>{categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select>{errorFor("categoryId")}</div>
      <div className="form-field"><label className="label" htmlFor="unitId">Unit of measure</label><select id="unitId" className="select" {...form.register("unitId")}>{units.map((unit) => <option key={unit.id} value={unit.id}>{unit.name} ({unit.symbol})</option>)}</select><div className="hint">Units cannot change after movement history exists.</div>{errorFor("unitId")}</div>
      <div className="form-field"><label className="label" htmlFor="reorderThreshold">Low-stock threshold</label><input id="reorderThreshold" className="input" type="number" min="0" step="0.001" {...form.register("reorderThreshold", { valueAsNumber: true })} />{errorFor("reorderThreshold")}</div>
      {!editing ? <div className="form-field"><label className="label" htmlFor="initialStock">Initial stock</label><input id="initialStock" className="input" type="number" min="0" step="0.001" {...form.register("initialStock", { valueAsNumber: true })} />{errorFor("initialStock")}</div> : null}
      <div className="form-field full"><label className="label" htmlFor="description">Description</label><textarea id="description" className="textarea" {...form.register("description")} />{errorFor("description")}</div>
      {editing ? <input type="hidden" {...form.register("version", { valueAsNumber: true })} /> : null}
      <div className="form-actions form-field full"><Link className="button button-secondary" href={product ? `/products/${product.id}` : "/products"}>Cancel</Link><button className="button button-primary" type="submit" disabled={form.formState.isSubmitting}>{form.formState.isSubmitting ? "Saving…" : editing ? "Save changes" : "Create product"}</button></div>
    </div>
  </form>;
}
