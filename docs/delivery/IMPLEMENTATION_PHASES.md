# Implementation Phases

| Field | Value |
|---|---|
| Document | Implementation Phases & Exit Criteria (canonical) |
| Version | 1.0.0 |
| Source | Master prompt §9; `docs/reference/codex-prompts/01…07`; Codex Guide §10 |
| Status | Baseline |

**Operating rule:** implement one phase at a time; run verification; report per Rule 6; **stop and
wait for explicit approval** before the next phase.

## Phase 0 — Documentation Audit ✅

| | |
|---|---|
| Objective | Audit supplied documentation; produce canonical Markdown baseline; identify contradictions/gaps; establish traceability. |
| Exit condition | This documentation set + `DOCUMENTATION_AUDIT.md` reviewed and **approved by product owner**. |
| Blocking decisions | None to proceed to Phase 1; TBD-02/03/04/05/06/07/08/09 must be resolved before their dependent phases. |

## Current Execution Status

The repository now contains an implemented vertical-slice MVP across the foundation,
authentication/RBAC, catalog, commerce/access, learner, admin, and tutor areas. This is an
engineering execution slice using the documented working defaults, not approval of the remaining
product decisions. The production blockers in `docs/decisions/OPEN_DECISIONS.md` remain open.

Verification completed:

- API domain tests: 21 passed.
- API critical-flow E2E: 45 passed, 0 failed.
- API TypeScript production compile: passed.
- Web TypeScript check: passed.
- Web Next.js production build: passed.
- Web production route smoke test: `/`, `/programs`, `/login`, `/admin`, `/app`, `/tutor` returned HTTP 200.

## Phase 1 — Project Foundation

| | |
|---|---|
| Objective | Clean, maintainable monorepo foundation: Next.js + TS frontend, NestJS + TS backend, PostgreSQL + Prisma, Docker Compose, lint/typecheck/test tooling, `.env.example`, health checks, design-system foundation (Tailwind + shadcn/ui), logging/error conventions, docs. |
| Key decisions to record | Repo structure (monorepo layout, no tool without justification), PK strategy (DM-1), money representation (DM-2), pagination defaults. |
| Exit condition | Developer can run frontend, API, and database locally per README; lint/typecheck/build pass; Prisma applies baseline schema; no secrets committed. |
| Explicit exclusions | No authentication, payment, or learning business features. |

## Phase 2 — Authentication & Authorization

| | |
|---|---|
| Objective | Google OAuth/OIDC sign-in/out, identity persistence, account status, multiple roles, RBAC guards, role-aware navigation, admin user/role management (per approved scope), audit of role changes. |
| Key decisions to record | Session vs token strategy (GAP-22), first Super Admin bootstrap (GAP-20), permission list finalization, Google account restrictions (OD-09). |
| Exit condition | Google login maps to one internal user; session/logout work; backend guards enforce permissions; self-role-assignment rejected+audited; tests cover success/failure/denial/disabled-user cases. |
| Hard rules | Login ≠ paid access; never trust browser role claims; rate-limit auth endpoints; no token/secret logging. |

## Phase 3 — Learning Catalog & Management

| | |
|---|---|
| Objective | Program, Class/Cohort, Course, curriculum (sections/lessons), content metadata admin management; public catalog + detail pages; publication/registration state rules. |
| Key decisions to record | Delivery mode enum (GAP-17), program status enum (GAP-04), class_schedules vs live_sessions (GAP-13), media_assets table (GAP-14), curriculum inheritance program vs class (GAP-19), class public identifier (slug), purchase unit (GAP-11 — blocks Phase 4 more than Phase 3). |
| Exit condition | Admin can create and publish a valid class; guest can browse published/open offerings; unpublished offerings not discoverable; state rules tested; no purchases in this phase. |
| Hard rules | Publication ≠ registration status; existing enrollments unaffected by archive/unpublish. |

## Phase 4 — Order, Payment, Enrollment & Entitlement

| | |
|---|---|
| Objective | Checkout with price snapshot; payment attempt; provider webhook verification; idempotent fulfillment creating enrollment + entitlement exactly once; reconciliation job; order state machine. |
| Precondition decisions (block production activation) | Payment gateway (TBD-02); currency/tax/fee treatment (TBD-05 related); pending-payment expiry; seat reservation (TBD-06); refund policy (TBD-05); repeat purchase (TBD-08); price ownership (TBD-07). |
| Exit condition | Verified sandbox payment creates enrollment/entitlement exactly once; unverified payment never grants access; duplicate callbacks deduplicated; amount/order association verified; all critical paths tested (success, failure, retry, duplicate, concurrency). |
| Hard rules | Never trust frontend redirect; verify signatures; DB transactions; immutable/auditable payment event record; Order/Payment/Enrollment/Entitlement stay separate. |

## Phase 5 — Learner Experience

| | |
|---|---|
| Objective | Learner dashboard, My Learning, curriculum navigation, lesson player, approved content types, progress tracking, resume behavior, responsive accessible UI states. |
| Key decisions to record | Progress completion semantics; content access duration (TBD-01) for expiry behavior; video provider (TBD-03) for playback; preview lesson serving rule (GAP-18). |
| Exit condition | Learners find purchased items; access only entitlement-covered content; progress stored correctly; unauthorized access blocked server-side; works on desktop+mobile. |
| Hard rules | Entitlement validated on backend for every protected content request; public visibility ≠ content access; role ≠ access; no private URL exposure. |

## Phase 6 — Tutor Experience, Scheduling & QA

| | |
|---|---|
| Objective | Approved tutor/instructor workflows (dashboard, assigned classes/learners/sessions, attendance if enabled, authorized progress views); timezone-correct scheduling; then end-to-end quality pass across the MVP. |
| Precondition decisions | Tutor vs Instructor distinction (TBD-09); live-session provider (TBD-04); attendance scope (GAP-03). |
| Exit condition | Tutor sees only assigned/authorized resources; full E2E journey passes (admin setup → publish → purchase → fulfillment → learning → tutor scope); quality gates pass (unit/integration/API-authz/webhook idempotency/E2E/lint/typecheck/build/a11y/dependency checks); production readiness assessment with evidence. |
| Hard rule | Do not claim production readiness if critical TBDs, security gaps, or failing critical tests remain. |

## Phase 7 — Assessment & Advanced Learning (post-MVP)

Assignments, quizzes, grading, project submissions, feedback, certificates, advanced progress
analytics. Implement only after the MVP foundation is stable. Related: TBD-12 (certificate rules).

## Phase 8 — Production Readiness

E2E + security review, performance testing, database optimization, deployment preparation,
monitoring/logging, backup & recovery strategy, production configuration. Requires all
production blockers (MVP_SCOPE §6) resolved.

## Verification Requirements (every phase)

Run available lint, typecheck, unit/integration/E2E tests, build. Report exact commands and
results. Never claim verification that was not executed (Rule 9).
