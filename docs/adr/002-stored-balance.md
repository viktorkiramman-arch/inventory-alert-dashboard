# ADR 002: Store current balance and verify against ledger

## Decision
Each product stores `currentStock` for fast reads. Every stock change also inserts an immutable movement in the same database transaction.

## Guardrails
- Optimistic version check on the product row.
- Idempotency key uniqueness per business.
- Periodic reconciliation can compare the balance with the movement sum.
