# Codex Guide

| Field | Value |
|---|---|
| Document | AI-Assisted Implementation Guide (canonical) |
| Version | 1.0.0 |
| Source | Docx Part IV (Codex Implementation Guide); master prompt §12 |
| Status | Baseline |

## 1. Source of Truth Hierarchy

1. Explicit decisions and requirements confirmed by the product owner.
2. Canonical Markdown documents in `docs/`.
3. Existing accepted implementation and tests (if not contradicting approved requirements).
4. Reasonable engineering conventions.

If sources conflict: do not decide silently — explain the conflict and ask.

## 2. Operating Rules

- Treat PRD, SRS, and TechDoc as the source of truth. Do not invent new business rules.
- When requirements conflict: stop and report; never silently choose one.
- Mark unresolved requirements as `TBD`; ask before implementing anything that depends on them.
- Do not implement subscription, marketplace payout, affiliate, or AI features in MVP.
- Do not equate Google login with purchase or paid access.
- Do not grant access based on frontend state, query parameters, redirect URLs, or client-side payment success.
- Do not trust client-supplied prices, payment statuses, roles, user IDs, or entitlement state.
- All authorization enforced on the backend.
- User Panel and Admin Panel are separate in navigation/layout; same identity and authorization system.
- Learner, Tutor, Instructor share the User Panel; capabilities come from effective permissions.
- Program, Class, Course, Order, Payment, Enrollment, Entitlement are distinct domain concepts.
- Payment fulfillment is idempotent and auditable.
- Tests for business rules and access control are part of the definition of done.
- One bounded epic per implementation request; reference requirement IDs, modules, acceptance criteria, tests, and out-of-scope items.

## 3. Repository Structure (proposal)

```text
learning-platform/
  apps/
    web/                 # Public website + User Panel + Admin Panel
    api/                 # NestJS backend
  packages/
    ui/                  # Shared UI components
    types/               # Shared domain/API types
    validations/         # Shared schemas where appropriate
    config/              # Shared lint/tsconfig/build config
  docs/                  # (this documentation tree)
  infra/
    docker/
    scripts/
  .env.example
  docker-compose.yml
  README.md
```

Proposal only; separate frontend deployables are acceptable if shared packages and backend
domain boundaries are preserved. Confirm in Phase 1.

## 4. Backend Module Structure (proposal)

```text
src/
  modules/
    identity/  users/  access-control/  catalog/  programs/  classes/
    courses/  content/  commerce/  payments/  enrollments/  entitlements/
    learning-progress/  tutors/  live-sessions/  notifications/  audit/  reporting/
  common/
    guards/  decorators/  filters/  interceptors/  pipes/  database/  config/
  main.ts
```

## 5. Frontend Structure (proposal)

```text
src/
  app/
    (public)/  (auth)/  (user)/  admin/
  components/
    ui/  shared/  catalog/  learning/  admin/
  features/
    authentication/  catalog/  checkout/  my-learning/  profile/
    tutor/  program-management/  class-management/  user-management/
  lib/  hooks/  types/  styles/
```

## 6. Coding Standards

- TypeScript strict mode; no `any` unless documented and justified.
- Domain names match this documentation.
- Thin controllers; business logic in application/domain services.
- Database access behind repository/data-access patterns appropriate to the framework.
- Validate request DTOs at API boundaries.
- Explicit enums or controlled state-transition functions for domain statuses.
- Database transactions for order/payment/enrollment operations requiring atomicity.
- Idempotency keys for external events and retryable operations.
- No duplicated business rules across frontend and backend; frontend validation is UX only, backend is authoritative.
- No giant components/services; no cross-module database writes without a defined service boundary.
- Migrations for schema changes; never modify production schema manually.
- Tests for bug fixes and new business rules.

## 7. Database Rules

- Consistent opaque primary key strategy (finalize before first migration).
- Foreign keys for relational integrity.
- Unique constraints: provider identity, role assignment, provider event IDs, enrollment uniqueness (as policy permits).
- Indexes for common filters: `status`, `slug`, `user_id`, `class_id`, `order_number`, `provider_transaction_id`, registration dates.
- Money: decimal/integer minor units, never floating-point; explicit currency code.
- Timestamps UTC; IANA timezone for scheduled classes.
- Soft-delete/archive for entities referenced by financial or learning history.
- No raw card data; no binary video in PostgreSQL.

## 8. Security Rules

- Every protected endpoint declares authentication + permission requirements.
- Every resource read/write validates ownership, enrollment, assignment, or admin permission.
- Never trust browser-sent role/permission claims.
- Never expose private media storage keys or permanent signed URLs.
- Verify OAuth and payment provider responses server-side.
- Protect webhooks from forgery and replay.
- Secrets in environment/secret management; `.env.example` contains placeholders only.
- Log security-relevant events without logging secrets or sensitive tokens.

## 9. Definition of Done

- Requirement and acceptance criteria implemented.
- Backend authorization and validation implemented.
- Unit/integration tests cover critical business logic.
- Relevant E2E tests updated for user/admin workflows.
- API documentation updated.
- Database migration included and tested.
- Loading, empty, success, and error states implemented in UI.
- Responsive behavior verified.
- No secrets or production personal data committed.
- Audit logging present for sensitive admin operations.
- Known limitations and TBDs documented.

## 10. Implementation Task Template

```text
Context:
- Read the approved PRD, SRS, TechDoc, and Codex Guide.

Scope:
- Requirement IDs: [FR-...]
- Modules affected: [module names]
- User journey: [specific flow]

Expected behavior:
- [Given / When / Then acceptance criteria]

Constraints:
- Do not change unrelated modules.
- Do not invent unresolved business rules.
- Enforce authorization on the backend.
- Add/update tests and API documentation.

Deliverables:
- Code changes
- Database migration if required
- Tests
- Updated documentation
- Summary of assumptions and unresolved items
```
