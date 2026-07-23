# Build report

## Completed

- Added a persistent zero-dependency SQLite local setup and retained PostgreSQL 18 as the production provider.
- Added provider-specific Prisma clients, configuration, migrations, and idempotent seed data.
- Repaired database-backed credentials authentication and business membership resolution.
- Added password hashing, login throttling, role checks, same-origin mutation checks, and strict server-side validation.
- Made products, units, categories, movements, alerts, and audits business-scoped.
- Preserved optimistic versions, adjustment idempotency, append-only movements, negative-stock prevention, archiving, and immutable audit history.
- Added transactional alert creation, refresh, and resolution.
- Fixed dashboard monthly totals, category search, movement-history detail, form network errors, and mobile grid overflow.
- Updated current compatible dependencies and patched vulnerable transitive PostCSS and Sharp versions.
- Updated the README, environment example, Docker configuration, CI, architecture notes, and security notes.

## Verification

| Check | Result |
|---|---|
| `npm run lint` | Passed with no warnings |
| `npm run typecheck` | Passed |
| `npm test` | 9 tests passed |
| `npm run build` | Passed |
| `npm run dev` | SQLite migration/seed completed and Next.js reached Ready |
| `npm run test:e2e` | 9 desktop/mobile tests passed |
| SQLite Prisma validation | Passed |
| PostgreSQL Prisma validation | Passed |
| Clean SQLite migration and seed | Passed: 1 business, 4 products, 3 movements, 3 active alerts |
| `npm audit --omit=dev` | 0 vulnerabilities |
| Runtime log scan | No 500s or unhandled application errors |

The database-level verification confirmed that movement updates, audit updates, negative stock, and cross-business unit assignment are rejected. It also confirmed that archiving resolves the product's active alert.

The interactive browser pass verified dashboard rendering, sign-in, product creation and editing, stock adjustment, low-stock alerts, search, stock filters, detailed history, category creation, archiving, and the 390-by-844 mobile layout.

## Environment note

Docker is not installed on the verification machine. The PostgreSQL schema, client generation, migration files, Compose configuration, and Prisma configuration were validated, while the fully working SQLite fallback was migrated, seeded, exercised, and built locally.
