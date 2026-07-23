import { NextRequest, NextResponse } from "next/server";
import { productUpdateSchema } from "@/domain/validation";
import { apiError, AppError } from "@/lib/http";
import { getAppSession, requireRole, requireSameOrigin } from "@/server/authorization";
import { archiveProduct, getProduct, updateProduct } from "@/server/repositories/inventory-repository";

export async function GET(_: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    const session = await getAppSession();
    const { id } = await context.params;
    const data = await getProduct(session, id);
    if (!data) throw new AppError(404, "Product not found.", "NOT_FOUND");
    return NextResponse.json({ data });
  } catch (error) { return apiError(error); }
}

export async function PATCH(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    requireSameOrigin(request);
    const session = await getAppSession();
    requireRole(session, ["OWNER", "INVENTORY_MANAGER"]);
    const { id } = await context.params;
    const input = productUpdateSchema.parse(await request.json());
    const data = await updateProduct(session, id, input);
    return NextResponse.json({ data });
  } catch (error) { return apiError(error); }
}

export async function DELETE(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    requireSameOrigin(request);
    const session = await getAppSession();
    requireRole(session, ["OWNER", "INVENTORY_MANAGER"]);
    const { id } = await context.params;
    const data = await archiveProduct(session, id);
    return NextResponse.json({ data });
  } catch (error) { return apiError(error); }
}
