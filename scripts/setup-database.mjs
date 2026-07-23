import "dotenv/config";
import { spawnSync } from "node:child_process";
import { closeSync, mkdirSync, openSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

if (process.env.DEMO_MODE === "true") {
  process.exit(0);
}

const npmCli = process.env.npm_execpath;
if (!npmCli) {
  console.error("npm_execpath is unavailable. Run this command through npm.");
  process.exit(1);
}
const isPostgres = process.env.DATABASE_URL?.startsWith("postgres");
const deployScript = isPostgres ? "db:deploy:postgres" : "db:deploy";

if (!isPostgres) {
  const url = process.env.DATABASE_URL ?? "file:./prisma/dev.db";
  const databasePath = url.startsWith("file://")
    ? fileURLToPath(url)
    : path.resolve(url.slice("file:".length));
  mkdirSync(path.dirname(databasePath), { recursive: true });
  closeSync(openSync(databasePath, "a"));
}

for (const script of [deployScript, "db:seed"]) {
  const result = spawnSync(process.execPath, [npmCli, "run", script], {
    stdio: "inherit",
    env: process.env
  });

  if (result.status !== 0) {
    if (result.error) console.error(result.error);
    process.exit(result.status ?? 1);
  }
}
