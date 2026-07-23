import { NextResponse } from "next/server";
import { apiError } from "@/lib/http";
import { getAppSession } from "@/server/authorization";
import { getDashboard } from "@/server/repositories/inventory-repository";

export async function GET() {
  try { const session = await getAppSession(); return NextResponse.json({ data: await getDashboard(session) }); }
  catch (error) { return apiError(error); }
}
