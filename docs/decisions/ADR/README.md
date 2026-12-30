# ADR — Architecture Decision Records

Lightweight ADRs record technically significant decisions and their context.

## Index

| ADR | Title | Status | Date |
|---|---|---|---|
| [0001](0001-documentation-baseline.md) | Canonical documentation baseline from DOCX v1.0.0 | Accepted | 2026-12-29 |
| 0002 | *(reserved — repository & tooling structure)* | Proposed (Phase 1) | — |
| 0003 | *(reserved — primary key & money representation)* | Proposed (Phase 1) | — |
| 0004 | *(reserved — session strategy cookie vs token)* | Proposed (Phase 2) | — |

## Template

```markdown
# ADR-NNNN — Title

- **Status:** Proposed | Accepted | Superseded by ADR-XXXX
- **Date:** YYYY-MM-DD
- **Deciders:** [names/roles]

## Context
What problem and forces are at play?

## Decision
What was decided?

## Consequences
What becomes easier/harder? What are the trade-offs?

## Alternatives Considered
Options rejected and why.
```

Rules:
- Business-policy decisions are **never** recorded as accepted ADRs — they live in
  [OPEN_DECISIONS.md](../OPEN_DECISIONS.md) until the product owner confirms them.
- ADRs are immutable once accepted; supersede instead of editing.
