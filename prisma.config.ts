import "dotenv/config";
import { defineConfig } from "prisma/config";

const configuredUrl = process.env.DATABASE_URL;
const sqliteUrl = !configuredUrl || configuredUrl === "file:./prisma/dev.db"
  ? "file:./prisma/dev.db"
  : configuredUrl.startsWith("file:")
    ? configuredUrl
    : "file:./prisma/dev.db";

export default defineConfig({
  schema: "prisma/sqlite/schema.prisma",
  migrations: {
    path: "prisma/sqlite/migrations"
  },
  datasource: {
    url: sqliteUrl
  }
});
