# StockSignal Inventory Alert Dashboard

StockSignal is a local-first inventory dashboard for products, categories, stock movements, low-stock alerts, search, history, and operational summaries.

**Live preview:** [https://viktorkiramman-arch.github.io/inventory-alert-dashboard/](https://viktorkiramman-arch.github.io/inventory-alert-dashboard/)

The GitHub Pages preview is an interactive, browser-local demo of the dashboard. The full application in this repository uses authenticated Next.js API routes and SQLite or PostgreSQL persistence.

## Requirements

- Node.js 22.12 or newer
- npm 10 or newer
- Docker Desktop only when using PostgreSQL

SQLite is the default and needs no separate database installation.

## Quick start with SQLite

PowerShell:

```powershell
Copy-Item .env.example .env
npm install
npm run dev
```

macOS or Linux:

```bash
cp .env.example .env
npm install
npm run dev
```

Open `http://localhost:3000`.

`npm run dev` applies pending SQLite migrations and idempotently loads demo data before starting Next.js. The database is stored at `prisma/dev.db`.

For a local-only run, the placeholder `AUTH_SECRET` works. Before sharing or deploying the app, replace it with a random value of at least 32 characters:

```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"
```

## Demo account

- Email: `owner@stocksignal.demo`
- Password: `demo-password`

The account is stored with a bcrypt password hash. Change `DEMO_EMAIL` and `DEMO_PASSWORD`, then run `npm run db:seed`, to replace the local credentials.

## PostgreSQL with Docker

The included Compose service uses PostgreSQL 18 and a persistent named volume.

```powershell
docker compose up -d
Copy-Item .env.example .env
```

Change `DATABASE_URL` in `.env` to:

```dotenv
DATABASE_URL="postgresql://inventory:inventory@localhost:5432/inventory_dashboard?schema=public"
```

Then run:

```powershell
npm install
npm run db:setup
npm run dev
```

`db:setup` detects the PostgreSQL URL, applies the PostgreSQL migration set, and loads the seed data. If Docker is unavailable, keep the default `file:./prisma/dev.db` URL and use SQLite.

## Database commands

| Command | Purpose |
|---|---|
| `npm run db:setup` | Apply the correct migration set and seed the configured database |
| `npm run db:generate` | Generate both SQLite and PostgreSQL Prisma clients |
| `npm run db:migrate` | Create a SQLite development migration |
| `npm run db:migrate:postgres` | Create a PostgreSQL development migration |
| `npm run db:deploy` | Apply SQLite migrations |
| `npm run db:deploy:postgres` | Apply PostgreSQL migrations |
| `npm run db:seed` | Idempotently load the local account and inventory data |
| `npm run db:studio` | Open Prisma Studio for SQLite |
| `npm run db:studio:postgres` | Open Prisma Studio for PostgreSQL |

SQLite and PostgreSQL use provider-specific schemas and migrations because Prisma providers are fixed at client-generation time.

## Main routes

| Route | Purpose |
|---|---|
| `/` | Dashboard totals, recent movements, category mix, and alerts |
| `/products` | Search, filter, sort, and inspect products |
| `/products/new` | Create a product with optional initial stock |
| `/products/[id]` | Product detail and append-only history |
| `/products/[id]/edit` | Edit metadata and reorder threshold |
| `/products/[id]/adjust` | Receive, remove, return, or correct stock |
| `/low-stock` | Low-stock and out-of-stock queue |
| `/history` | Inventory movement history |
| `/categories` | Category list and creation |
| `/settings` | Active storage and inventory rules |

## Inventory guarantees

- Every stock change creates an immutable inventory movement.
- Database triggers block movement and audit-log updates or deletes.
- Product versions prevent stale concurrent writes.
- Business-scoped idempotency keys make adjustment retries safe.
- Negative stock is blocked in domain logic and at the database layer unless the business enables it.
- Products, categories, units, movements, alerts, users, and audit records are business-scoped.
- Mutating API routes require an authorized role and reject cross-site browser requests.
- Low-stock alerts open, update, and resolve in the same transaction as the stock or threshold change.
- Archived products retain their SKU and history and cannot receive new movements.

## Quality checks

```powershell
npm run lint
npm run typecheck
npm test
npm run build
npm run test:e2e
npm audit --omit=dev
```

Playwright covers Chromium desktop and a Chromium mobile viewport. The suite signs in through the real credentials flow and verifies dashboard health, search, product creation and editing, stock adjustments, history, idempotency, negative-stock prevention, alerts, category creation, archiving, and mobile interaction.

## Production deployment

1. Use PostgreSQL rather than SQLite.
2. Set a strong unique `AUTH_SECRET`.
3. Set `DEMO_MODE="false"`.
4. Use a managed database with TLS, backups, and least-privilege credentials.
5. Run `npm run db:deploy:postgres` during the release.
6. Run `npm run build`, then `npm start`.
7. Do not run `npm run db:seed` against production data.

The PostgreSQL adapter uses the standard `pg` driver. Configure connection limits and timeouts for the selected host or pooler.

## Architecture

Route handlers validate untrusted input with Zod, authorization resolves the current user and business from Auth.js, repository functions isolate all queries by business, and transactional domain operations update stored balances, movements, alerts, and audit records together.

See:

- [Architecture](docs/diagrams/architecture.md)
- [Data model](docs/diagrams/data-model.md)
- [Append-only movements ADR](docs/adr/001-append-only-movements.md)
- [Stored balance ADR](docs/adr/002-stored-balance.md)

## Project Commands

Use these commands for this repo:

- Install: `npm install`
- Dev: `npm run dev`
- Build: `npm run build`
- Test: `npm test` and `npm run test:e2e`
- Lint: `npm run lint`
- Type-check: `npm run typecheck`
- Format: no formatter command is configured

## License

MIT
