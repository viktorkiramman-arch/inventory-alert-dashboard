import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { InventoryRuleError } from "@/domain/inventory";

export class AppError extends Error {
  constructor(public status: number, message: string, public code = "APP_ERROR") {
    super(message);
  }
}

export function apiError(error: unknown): NextResponse {
  if (error instanceof ZodError) {
    return NextResponse.json({ error: "Validation failed.", code: "VALIDATION_ERROR", details: error.flatten() }, { status: 400 });
  }
  if (error instanceof AppError) {
    return NextResponse.json({ error: error.message, code: error.code }, { status: error.status });
  }
  if (error instanceof InventoryRuleError) {
    return NextResponse.json({ error: error.message, code: error.code }, { status: 409 });
  }
  console.error(error);
  return NextResponse.json({ error: "The request could not be completed.", code: "INTERNAL_ERROR" }, { status: 500 });
}
