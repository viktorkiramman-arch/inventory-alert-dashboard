import { movementLabels } from "@/domain/inventory";
import { formatDate, formatQuantity } from "@/lib/format";
import type { InventoryMovement } from "@/types/inventory";

export function MovementList({ movements, compact = false }: { movements: InventoryMovement[]; compact?: boolean }) {
  if (movements.length === 0) return <div className="empty"><h2>No movement history</h2><p>Stock receipts, usage, damage, and corrections will appear here.</p></div>;
  return <ul className="movement-list">
    {movements.map((movement) => <li key={movement.id} className="movement-item">
      <div className="movement-icon" aria-hidden="true">{movement.quantityDelta >= 0 ? "+" : "−"}</div>
      <div>
        <div className="movement-title">{compact ? movement.productName : movementLabels[movement.type]}</div>
        <div className="movement-detail">{compact ? `${movementLabels[movement.type]} · ${movement.productSku}` : movement.reason} · {formatDate(movement.createdAt, true)}{movement.actorName ? ` · ${movement.actorName}` : ""}</div>
        {!compact && movement.notes ? <div className="movement-detail">{movement.notes}</div> : null}
      </div>
      <div className={`movement-qty ${movement.quantityDelta >= 0 ? "positive" : "negative"}`}>{movement.quantityDelta > 0 ? "+" : ""}{formatQuantity(movement.quantityDelta, 3)}{!compact ? ` → ${formatQuantity(movement.balanceAfter, 3)}` : ""}</div>
    </li>)}
  </ul>;
}
