import { NextRequest, NextResponse } from "next/server";
import { stockAdjustmentSchema } from "@/domain/validation";
import { apiError } from "@/lib/http";
import { getAppSession, requireRole, requireSameOrigin } from "@/server/authorization";
import { adjustStock, listMovements } from "@/server/repositories/inventory-repository";

export async function GET(_: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    const session = await getAppSession();
    const { id } = await context.params;
    const data = await listMovements(session, id);
    return NextResponse.json({ data });
  } catch (error) { return apiError(error); }
}

export async function POST(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    requireSameOrigin(request);
    const session = await getAppSession();
    requireRole(session, ["OWNER", "INVENTORY_MANAGER", "STAFF"]);
    const { id } = await context.params;
    const input = stockAdjustmentSchema.parse(await request.json());
    const data = await adjustStock(session, id, input);
    return NextResponse.json({ data }, { status: 201 });
  } catch (error) { return apiError(error); }
}
