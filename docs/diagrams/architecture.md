# Architecture

```mermaid
flowchart LR
  Browser[Next.js UI] --> Routes[Route handlers]
  Routes --> Auth[Auth.js, CSRF checks, and RBAC]
  Routes --> Validation[Zod validation]
  Validation --> Services[Domain services]
  Services --> Repositories[Repository boundary]
  Repositories --> Demo[In-memory demo store]
  Repositories --> SQLiteClient[Prisma SQLite client]
  Repositories --> PostgresClient[Prisma PostgreSQL client]
  SQLiteClient --> SQLite[(Local SQLite)]
  PostgresClient --> Postgres[(PostgreSQL 18)]
  Services --> Ledger[Append-only movement ledger]
  Services --> Audit[Append-only audit log]
  Services --> Alerts[Transactional alert reconciliation]
```

SQLite is the default persistent local provider. PostgreSQL uses the same repository and domain contracts with a provider-specific generated client and migration set. The optional in-memory demo store is enabled only when `DEMO_MODE=true`.
