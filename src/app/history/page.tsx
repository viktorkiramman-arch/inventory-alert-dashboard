import Link from "next/link";
import { MovementList } from "@/components/movement-list";
import { movementLabels } from "@/domain/inventory";
import { movementTypeFilterSchema } from "@/domain/validation";
import { getAppSession } from "@/server/authorization";
import { listMovements } from "@/server/repositories/inventory-repository";
import type { MovementType } from "@/types/inventory";

export const metadata = { title: "Inventory history" };

export default async function HistoryPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams;
  const requestedType = Array.isArray(params.type) ? params.type[0] : params.type;
  const rawType = movementTypeFilterSchema.catch(undefined).parse(requestedType);
  const session = await getAppSession();
  const movements = await listMovements(session, undefined, rawType);
  const types = Object.keys(movementLabels) as MovementType[];
  return <div className="page"><div className="page-header"><div><h1 className="page-title">Inventory history</h1><p className="page-description">An append-only record of receipts, usage, losses, damage, returns, and corrections.</p></div></div><section className="card"><form className="filters" action="/history"><div><select className="select" name="type" defaultValue={rawType ?? ""} aria-label="Filter by movement type"><option value="">All movement types</option>{types.map((type) => <option key={type} value={type}>{movementLabels[type]}</option>)}</select></div><div className="filter-actions"><button className="button button-primary">Apply</button><Link className="button button-secondary" href="/history">Reset</Link></div></form><div className="card-body"><MovementList movements={movements} /></div></section></div>;
}
