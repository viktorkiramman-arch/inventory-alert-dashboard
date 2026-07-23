"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { calculateNextStock, movementLabels, signedQuantity } from "@/domain/inventory";
import { stockAdjustmentSchema, type StockAdjustmentInput } from "@/domain/validation";
import { formatQuantity } from "@/lib/format";
import type { MovementType, Product } from "@/types/inventory";

const types: MovementType[] = ["RECEIVED", "SALE_OR_USAGE", "DAMAGED", "LOST", "RETURNED", "CORRECTION", "MANUAL_ADJUSTMENT"];

export function StockAdjustmentForm({ product }: { product: Product }) {
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(null);
  const form = useForm<StockAdjustmentInput>({
    resolver: zodResolver(stockAdjustmentSchema),
    defaultValues: { type: "RECEIVED", quantity: 1, reason: "", notes: "", version: product.version, idempotencyKey: crypto.randomUUID() }
  });
  const type = useWatch({ control: form.control, name: "type" }) ?? "RECEIVED";
  const quantity = Number(useWatch({ control: form.control, name: "quantity" }) || 0);
  const projected = useMemo(() => {
    try { return calculateNextStock({ currentStock: product.currentStock, type, quantity, allowNegative: false }); }
    catch { return product.currentStock + signedQuantity(type, quantity); }
  }, [product.currentStock, quantity, type]);

  async function submit(values: StockAdjustmentInput) {
    setServerError(null);
    try {
      const response = await fetch(`/api/products/${product.id}/movements`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(values) });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) {
        setServerError(body.error ?? "Stock could not be updated.");
        return;
      }
      router.push(`/products/${product.id}?adjusted=1`);
      router.refresh();
    } catch {
      setServerError("Stock could not be updated. Check the local server and try again.");
    }
  }

  return <form className="card" onSubmit={form.handleSubmit(submit)} noValidate>
    <div className="card-header"><h2 className="card-title">Record stock movement</h2></div>
    <div className="card-body form-grid">
      {serverError ? <div className="notice notice-error form-field full" role="alert">{serverError}</div> : null}
      <div className="form-field"><label className="label" htmlFor="type">Movement type</label><select id="type" className="select" {...form.register("type")}>{types.map((value) => <option key={value} value={value}>{movementLabels[value]}</option>)}</select></div>
      <div className="form-field"><label className="label" htmlFor="quantity">Quantity</label><input id="quantity" className="input" type="number" step={product.decimalPlaces ? "0.001" : "1"} {...form.register("quantity", { valueAsNumber: true })} />{form.formState.errors.quantity ? <div className="field-error">{form.formState.errors.quantity.message}</div> : null}<div className="hint">For correction or manual adjustment, use a negative value to reduce stock.</div></div>
      <div className="form-field full"><label className="label" htmlFor="reason">Reason</label><input id="reason" className="input" placeholder="Example: Supplier delivery INV-1042" {...form.register("reason")} />{form.formState.errors.reason ? <div className="field-error">{form.formState.errors.reason.message}</div> : null}</div>
      <div className="form-field full"><label className="label" htmlFor="notes">Notes</label><textarea id="notes" className="textarea" placeholder="Optional supporting details" {...form.register("notes")} /></div>
      <div className="projected form-field full"><div><div className="metric-label">Projected stock</div><div className="hint">Current {formatQuantity(product.currentStock, product.decimalPlaces)} {product.unitSymbol} · Change {signedQuantity(type, quantity) > 0 ? "+" : ""}{formatQuantity(signedQuantity(type, quantity), product.decimalPlaces)}</div></div><strong className={projected < 0 ? "negative" : ""}>{formatQuantity(projected, product.decimalPlaces)} {product.unitSymbol}</strong></div>
      <input type="hidden" {...form.register("version", { valueAsNumber: true })} />
      <input type="hidden" {...form.register("idempotencyKey")} />
      <div className="form-actions form-field full"><Link className="button button-secondary" href={`/products/${product.id}`}>Cancel</Link><button className="button button-primary" type="submit" disabled={form.formState.isSubmitting || projected < 0}>{form.formState.isSubmitting ? "Recording…" : "Record movement"}</button></div>
    </div>
  </form>;
}
