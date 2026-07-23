import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient as PostgresPrismaClient } from "@/generated/prisma/client";
import { PrismaClient as SqlitePrismaClient } from "@/generated/prisma-sqlite/client";

type AppPrismaClient = SqlitePrismaClient;

const globalForPrisma = globalThis as unknown as { prisma?: AppPrismaClient };

export function getDatabaseUrl(): string {
  return process.env.DATABASE_URL ?? "file:./prisma/dev.db";
}

export function isPostgresDatabase(): boolean {
  return getDatabaseUrl().startsWith("postgres");
}

function createClient(): AppPrismaClient {
  const url = getDatabaseUrl();

  if (url.startsWith("file:")) {
    return new SqlitePrismaClient({
      adapter: new PrismaBetterSqlite3({ url })
    });
  }

  if (url.startsWith("postgres")) {
    return new PostgresPrismaClient({
      adapter: new PrismaPg({ connectionString: url })
    }) as unknown as AppPrismaClient;
  }

  throw new Error("DATABASE_URL must use a file:, postgresql:, or postgres: URL.");
}

export const prisma = globalForPrisma.prisma ?? createClient();
if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
