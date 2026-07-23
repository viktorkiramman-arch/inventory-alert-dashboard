# ADR 001: Append-only inventory movements

## Decision
Finalized stock movements are immutable. Errors are corrected with compensating movements linked to the original record.

## Why
This preserves a complete history, supports auditability, and prevents silent balance rewrites.
