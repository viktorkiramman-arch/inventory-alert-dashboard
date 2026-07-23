"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { categoryInputSchema, type CategoryInput } from "@/domain/validation";

export function CategoryForm() {
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(null);
  const form = useForm<CategoryInput>({ resolver: zodResolver(categoryInputSchema), defaultValues: { name: "", description: "" } });
  async function submit(values: CategoryInput) {
    setServerError(null);
    try {
      const response = await fetch("/api/categories", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(values) });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) { setServerError(body.error ?? "Category could not be created."); return; }
      form.reset();
      router.refresh();
    } catch {
      setServerError("Category could not be created. Check the local server and try again.");
    }
  }
  return <form className="card" onSubmit={form.handleSubmit(submit)}>
    <div className="card-header"><h2 className="card-title">Add category</h2></div>
    <div className="card-body form-grid">
      {serverError ? <div className="notice notice-error form-field full">{serverError}</div> : null}
      <div className="form-field"><label className="label" htmlFor="category-name">Name</label><input id="category-name" className="input" {...form.register("name")} />{form.formState.errors.name ? <div className="field-error">{form.formState.errors.name.message}</div> : null}</div>
      <div className="form-field"><label className="label" htmlFor="category-description">Description</label><input id="category-description" className="input" {...form.register("description")} /></div>
      <div className="form-actions form-field full"><button className="button button-primary" type="submit" disabled={form.formState.isSubmitting}>{form.formState.isSubmitting ? "Adding…" : "Add category"}</button></div>
    </div>
  </form>;
}
