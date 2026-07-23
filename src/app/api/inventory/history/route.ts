import { NextRequest, NextResponse } from "next/server";
import { movementTypeFilterSchema } from "@/domain/validation";
import { apiError } from "@/lib/http";
import { getAppSession } from "@/server/authorization";
import { listMovements } from "@/server/repositories/inventory-repository";

export async function GET(request: NextRequest) {
  try {
    const session = await getAppSession();
    const productId = request.nextUrl.searchParams.get("productId")?.slice(0, 100) || undefined;
    const type = movementTypeFilterSchema.parse(request.nextUrl.searchParams.get("type") || undefined);
    const data = await listMovements(session, productId, type);
    return NextResponse.json({ data });
  } catch (error) { return apiError(error); }
}
