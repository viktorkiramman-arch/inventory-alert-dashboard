# Security

Do not report vulnerabilities in public issues. Share a minimal reproduction privately with the repository owner.

Production deployments must disable demo mode, set a unique Auth.js secret of at least 32 random characters, use managed PostgreSQL with TLS and least-privilege credentials, restrict environment variables, preserve login rate limiting, and retain append-only audit records.

Mutating routes enforce authenticated roles and reject cross-site browser requests. Database triggers protect movement and audit immutability, negative-stock rules, and business-scoped relationships even when data is accessed outside the application.
