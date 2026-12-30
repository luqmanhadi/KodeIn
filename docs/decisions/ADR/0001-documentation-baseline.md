# ADR-0001 — Canonical Documentation Baseline from DOCX v1.0.0

- **Status:** Accepted
- **Date:** 2026-12-29
- **Deciders:** Phase 0 audit (engineering); subject to product-owner review

## Context

The only product input is `Learning_Platform_Product_Documentation_v1.0.docx` (v1.0.0, 28 Dec
2026) — a consolidated PRD/SRS/TechDoc/Codex Guide — plus a Codex prompt pack. DOCX is a poor
format for machine-assisted development: it cannot be diffed, searched reliably, or referenced
by stable IDs from code and tests.

## Decision

Adopt the Markdown document set under `docs/` as the **canonical, traceable baseline**:

- `docs/product/` — PRD, SRS, BUSINESS_RULES, USER_ROLES_AND_PERMISSIONS, ACCEPTANCE_CRITERIA, REQUIREMENTS_TRACEABILITY
- `docs/technical/` — TECHNICAL_ARCHITECTURE, DATABASE_DESIGN, API_SPECIFICATION, SECURITY_AND_AUTHORIZATION
- `docs/delivery/` — MVP_SCOPE_AND_ROADMAP, IMPLEMENTATION_PHASES, CODEX_GUIDE
- `docs/decisions/` — OPEN_DECISIONS register + ADRs
- `docs/reference/` — original DOCX, plain-text extraction, and the codex prompt pack (preserved verbatim)

Requirement IDs from the source (FR-*, BR-*, NFR-*, UC-*, OD-*, TBD-*) are preserved unchanged;
audit findings use GAP-xx/D-xx/DM-xx prefixes so original and new IDs never collide.

## Consequences

- `docs/` becomes the working source of truth; the DOCX is frozen as reference input.
- Any change to requirements must update the canonical Markdown (and DOCX stays untouched).
- Unresolved items remain explicitly TBD — none were resolved during extraction.

## Alternatives Considered

- Work directly from the DOCX: rejected — not diffable, not referenceable by stable anchors.
- Rewrite/normalize the source content: rejected for Phase 0 — the baseline must preserve the
  author's requirements verbatim in meaning; normalization decisions belong to the product owner.
