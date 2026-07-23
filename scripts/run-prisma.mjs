import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const prismaCli = fileURLToPath(new URL("../node_modules/prisma/build/index.js", import.meta.url));
const result = spawnSync(process.execPath, [prismaCli, ...process.argv.slice(2)], {
  stdio: "inherit",
  env: {
    ...process.env,
    // Prisma's Windows schema engine can exit without diagnostics when creating
    // a new SQLite file unless engine logging is initialized.
    RUST_LOG: process.env.RUST_LOG ?? "info"
  }
});

if (result.error) console.error(result.error);
process.exit(result.status ?? 1);
