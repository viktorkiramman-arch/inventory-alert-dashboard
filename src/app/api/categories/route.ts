import { NextRequest, NextResponse } from "next/server";
import { categoryInputSchema } from "@/domain/validation";
import { apiError } from "@/lib/http";
import { getAppSession, requireRole, requireSameOrigin } from "@/server/authorization";
import { createCategory, listCategories } from "@/server/repositories/inventory-repository";

export async function GET() {
  try { const session = await getAppSession(); return NextResponse.json({ data: await listCategories(session) }); }
  catch (error) { return apiError(error); }
}

export async function POST(request: NextRequest) {
  try {
    requireSameOrigin(request);
    const session = await getAppSession();
    requireRole(session, ["OWNER", "INVENTORY_MANAGER"]);
    const data = await createCategory(session, categoryInputSchema.parse(await request.json()));
    return NextResponse.json({ data }, { status: 201 });
  } catch (error) { return apiError(error); }
}
