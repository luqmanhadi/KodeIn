# Learning Platform — Documentation

Canonical documentation for the **Digital Learning & Mentoring Platform**. Extracted and organized
during Phase 0 from `Learning_Platform_Product_Documentation_v1.0.docx` (v1.0.0, 28 Dec 2026).

**Read first:** [DOCUMENTATION_AUDIT.md](DOCUMENTATION_AUDIT.md) — Phase 0 findings, gaps, and the
decisions awaiting product-owner confirmation.

## Status Legend

| Mark | Meaning |
|---|---|
| CONFIRMED | Stated as a requirement in the source document. |
| PROPOSED | Recommendation in the source; not yet confirmed. |
| TBD | Explicitly unresolved — implementation must not assume an answer. |

## Document Map

```text
docs/
├── README.md                        ← you are here
├── DOCUMENTATION_AUDIT.md           ← Phase 0 audit report
├── product/
│   ├── PRD.md                       # Vision, personas, business model, journeys
│   ├── SRS.md                       # Functional/non-functional requirements (FR-*, NFR-*)
│   ├── BUSINESS_RULES.md            # BR-001…016 + design rules DR-*
│   ├── USER_ROLES_AND_PERMISSIONS.md# Role & permission matrix
│   ├── ACCEPTANCE_CRITERIA.md       # AC-* incl. MVP acceptance gate
│   └── REQUIREMENTS_TRACEABILITY.md # Requirement → AC → API → DB → test
├── technical/
│   ├── TECHNICAL_ARCHITECTURE.md    # Stack, modules, payment/fulfillment flow
│   ├── DATABASE_DESIGN.md           # Logical model, gaps (DM-*)
│   ├── API_SPECIFICATION.md         # Endpoint inventory, conventions, gaps
│   └── SECURITY_AND_AUTHORIZATION.md# OAuth, RBAC, webhook, media, audit
├── delivery/
│   ├── MVP_SCOPE_AND_ROADMAP.md     # Releases, module matrix, production blockers
│   ├── IMPLEMENTATION_PHASES.md     # Phase 0–8 with exit criteria
│   └── CODEX_GUIDE.md               # AI implementation rules & standards
├── decisions/
│   ├── OPEN_DECISIONS.md            # Consolidated register (OD-*/TBD-*/D-*)
│   └── ADR/                         # Architecture decision records
└── reference/
    ├── Learning_Platform_Product_Documentation_v1.0.docx   # Original input (frozen)
    ├── Learning_Platform_Product_Documentation_v1.0.extracted.txt
    └── codex-prompts/               # Phase prompts 0–6 + master instructions
```

## Source-of-Truth Hierarchy

1. Explicit decisions confirmed by the product owner.
2. These canonical Markdown documents.
3. Existing accepted implementation and tests (if not contradicting approved requirements).
4. Reasonable engineering conventions.

If sources conflict: do not decide silently — report and ask.

## Glossary

| Term | Meaning |
|---|---|
| Authentication | Verifying who the user is. |
| Authorization | Determining what the authenticated user may do. |
| RBAC | Role-Based Access Control; permissions grouped into roles. |
| OAuth 2.0 / OIDC | Standards used to authenticate with Google and obtain verified identity claims. |
| Program | Sellable learning offering or curriculum definition. |
| Class / Cohort | A scheduled delivery instance of a program. |
| Course | Reusable learning content (sections → lessons). |
| Section | Logical grouping of lessons within a course. |
| Lesson | Learning unit: video, article, document, quiz, assignment. |
| Live Session | Scheduled tutor-led learning event associated with a class. |
| Enrollment | Learner participation in a class/program. |
| Entitlement | Right to access a learning resource for a defined period. |
| Order | Commercial record representing a user's purchase. |
| Payment | Provider transaction or payment attempt. |
| Webhook | Server-to-server event notification from an external provider. |
| Idempotency | Repeating the same operation/event never creates duplicate effects. |

## ID Conventions

| Prefix | Meaning | Origin |
|---|---|---|
| FR-* | Functional requirement | Source doc |
| NFR-* | Non-functional requirement | Source doc |
| BR-* | Business rule | Source doc |
| DR-* | Design rule (engineering-level) | Source doc |
| UC-* | Use case | Source doc |
| G-* | Product goal | Source doc |
| AC-* | Acceptance criterion | Source doc / derived |
| OD-* | Open decision (PRD §10) | Source doc |
| TBD-* | Open decision (Appendix B) | Source doc |
| GAP-* | Audit finding: missing/underspecified requirement | Phase 0 |
| D-* | Audit finding: derived open decision | Phase 0 |
| DM-* | Data-model open item | Phase 0 |
