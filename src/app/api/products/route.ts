import { NextRequest, NextResponse } from "next/server";
import { productFiltersSchema, productInputSchema } from "@/domain/validation";
import { apiError } from "@/lib/http";
import { getAppSession, requireRole, requireSameOrigin } from "@/server/authorization";
import { createProduct, listProducts } from "@/server/repositories/inventory-repository";

export async function GET(request: NextRequest) {
  try {
    const session = await getAppSession();
    const search = request.nextUrl.searchParams;
    const rawFilters = Object.fromEntries(
      ["query", "categoryId", "stockStatus", "archived", "sort", "direction"]
        .map((key) => [key, search.get(key) || undefined])
    );
    const data = await listProducts(session, productFiltersSchema.parse(rawFilters));
    return NextResponse.json({ data });
  } catch (error) { return apiError(error); }
}

export async function POST(request: NextRequest) {
  try {
    requireSameOrigin(request);
    const session = await getAppSession();
    requireRole(session, ["OWNER", "INVENTORY_MANAGER"]);
    const input = productInputSchema.parse(await request.json());
    const data = await createProduct(session, input);
    return NextResponse.json({ data }, { status: 201 });
  } catch (error) { return apiError(error); }
}
