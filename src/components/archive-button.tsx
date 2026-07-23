"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function ArchiveButton({ productId, productName }: { productId: string; productName: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  async function archive() {
    if (!window.confirm(`Archive ${productName}? Its SKU and history will be kept.`)) return;
    setLoading(true);
    try {
      const response = await fetch(`/api/products/${productId}`, { method: "DELETE" });
      if (!response.ok) {
        const body = await response.json().catch(() => ({}));
        window.alert(body.error ?? "The product could not be archived.");
        return;
      }
      router.push("/products?archived=include");
      router.refresh();
    } catch {
      window.alert("The product could not be archived. Check the local server and try again.");
    } finally {
      setLoading(false);
    }
  }
  return <button className="button button-danger" type="button" onClick={archive} disabled={loading}>{loading ? "Archiving…" : "Archive"}</button>;
}
