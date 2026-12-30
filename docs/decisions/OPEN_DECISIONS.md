# Open Decisions Register

| Field | Value |
|---|---|
| Document | Consolidated Open Decisions requiring product-owner confirmation |
| Version | 1.0.0 |
| Sources | Docx PRD §10 (OD-01…09), Appendix B (TBD-01…12); Phase 0 audit findings (GAP-xx, D-xx) |
| Status | **No decision in this register has been made.** Implementation must not silently resolve them. |

> The source document contains two overlapping registers (OD-xx in PRD §10 and TBD-xx in
> Appendix B). They are consolidated below; source IDs are cross-referenced. New items raised by
> the Phase 0 audit are numbered from D-13.

## Priority Key

- **P0** — blocks MVP implementation or production launch.
- **P1** — blocks a specific phase; workaround/abstraction possible.
- **P2** — needed before production but not before implementation.

## Commercial & Payment

| ID | Title | Priority | Impact | Options | Recommendation | Blocks |
|---|---|---|---|---|---|---|
| OD-02 / TBD-02 | **Payment gateway & payment methods** | P0 | Checkout integration, webhook verification, refund APIs, reconciliation. | Midtrans; Xendit; other Indonesian providers. | Evaluate both on: API/webhook ergonomics, sandbox quality, fees, supported methods (VA, e-wallet, QRIS), refund API. | Phase 4 (sandbox possible behind provider abstraction) |
| TBD-05 / OD-06 | **Refund / cancellation / transfer policy** | P0 (pre-launch) | Payment state machine; entitlement revocation (immediate vs scheduled vs manual review); BR-015. | (a) No refunds at MVP; (b) manual admin refunds with immediate revocation; (c) self-service with rules. | (b) for MVP — simplest auditable path; final choice is business. | Phase 4 state machine; refund tests |
| OD-05 | **Tutor compensation & instructor revenue share** | P2 | Payout automation excluded from MVP; platform-owned programs assumed. | Platform-owned only; commission model; hybrid. | Keep excluded from MVP per source. | Post-MVP marketplace |
| D-13 | **Tax/fee display & treatment in checkout** | P1 | Order totals, price snapshot fields (BR-014 snapshot includes discount/tax). | Tax-inclusive display; tax-exclusive + computed; ignore at MVP. | Confirm before Phase 4 checkout design. | Phase 4 |

## Access & Learning Policy

| ID | Title | Priority | Impact | Options | Recommendation | Blocks |
|---|---|---|---|---|---|---|
| OD-01 / TBD-01 | **Post-class content access duration** | P0 | Entitlement `starts_at/expires_at`, `content_access_policy`; learner experience after cohort ends; BR-016, GAP-07. | (a) Access expires with class end; (b) permanent access; (c) separate configurable access window. | (c) per source recommendation — separate participation dates from content access. | Phase 4 entitlement design, Phase 5 |
| OD-07 / TBD-06 | **Seat reservation during pending payment** | P1 | Overselling prevention (BR-010); checkout concurrency; reconciliation. | (a) Seat reserved at order creation with TTL expiry; (b) seat confirmed only at payment; (c) oversell tolerance with waitlist. | (a) with payment-timeout expiry job — prevents overselling; policy choice is business. | Phase 4 capacity checks |
| TBD-07 | **Price ownership: Program vs Class** | P1 | Where `price_amount` lives (currently on `classes`); checkout target (GAP-11); BR-014 snapshot source. | (a) Class-level only; (b) program-level default + class override; (c) separate SKU/offer entity. | (b) or (a); avoid (c) for MVP simplicity. Note data model currently assumes class-level. | Phase 3 schema, Phase 4 |
| TBD-08 | **Repeat purchase: multiple classes of same program** | P1 | Enrollment uniqueness constraint (`unique(user_id, class_id)`); My Learning display. | (a) Allowed — enroll per class; (b) blocked if active enrollment in same program exists. | (a) matches current schema; confirm. | Phase 4 |
| GAP-11 / D-14 | **Purchase unit** (program vs class offering) | P1 | Checkout route `/checkout/:programOrClassId`, `order_items.item_type` values, entitlement scoping (GAP-12). | (a) Purchase class only; (b) program or class; (c) program auto-includes latest open class. | (a) or (b) with clear rules; must align with TBD-07. | Phase 3/4 |
| TBD-DeliveryMode / GAP-17 | **Delivery mode enum & combinations** | P1 | Catalog display, checkout validation (e.g., self-paced without live sessions). | Fixed enum: self-paced, live, hybrid, cohort; define valid combos. | Confirm enum + which modes are MVP. | Phase 3 |
| GAP-08 / D-15 | **Free enrollment flow** | P1 | BM-01 says free is configurable; no flow specified (skip payment? zero-amount order?). | (a) Direct enrollment; (b) zero-amount order through same pipeline; (c) defer free to post-MVP. | (b) if free stays in scope — reuses idempotent pipeline. | Phase 4 |
| GAP-06 / D-16 | **Enrollment `Completed` trigger** | P2 | State machine; completion metrics; later certificates (TBD-12). | Completion % threshold; all required lessons; manual. | Define with TBD-12. | Phase 5+ |
| TBD-12 | **Certificate completion rules** | P2 | Phase 7 certificate issuance. | Attendance-based; completion %; quiz pass. | Defer to Phase 7 planning. | Phase 7 |

## Catalog & Class Operations

| ID | Title | Priority | Impact | Options | Recommendation | Blocks |
|---|---|---|---|---|---|---|
| GAP-05 / D-17 | **Registration status precedence & automation** | P1 | Conflicts between admin-set status and time/capacity-derived status (Not Open/Open/Closed/Full); needs scheduled transitions. | (a) Derived status computed from dates+capacity, admin override only to Close; (b) admin status authoritative. | (a) — deterministic, testable. | Phase 3/4 checkout validation |
| GAP-04 / D-18 | **Program publication status values** | P2 | Presumably same Draft/Published/Archived as classes. | Mirror class enum. | Mirror and confirm. | Phase 3 |
| GAP-19 / D-19 | **Curriculum inheritance: `program_courses` vs `class_courses`** | P1 | Which relationship drives learner curriculum/access for a class enrollment. | (a) class_courses authoritative; (b) program_courses with class overrides. | (a) for MVP. | Phase 3 |
| GAP-16 / D-20 | **Tutor & Live Session MVP boundary** ("limited MVP") | P1 | Which tutor capabilities ship in MVP vs Phase 1.1 (roster? sessions? attendance FR-TUTOR-004 Could?). | Roster+schedule view MVP; attendance Phase 1.1. | Confirm split. | Phase 6 |
| TBD-09 | **Tutor vs Instructor distinction in MVP** | P1 | Permission matrix (USER_ROLES §5); whether INSTRUCTOR role ships at MVP. | (a) Both roles; (b) single content-manager role at MVP; (c) instructor post-MVP. | Confirm; matrix documents proposed distinction. | Phase 2 RBAC seeding, Phase 6 |
| GAP-21 / D-21 | **Platform settings scope** (`/admin/settings`) | P2 | No requirements exist for settings content. | Define minimal settings keys; defer rest. | Defer mostly; confirm. | Post-MVP |

## Identity & Security

| ID | Title | Priority | Impact | Options | Recommendation | Blocks |
|---|---|---|---|---|---|---|
| OD-09 | **Google account registration restrictions** | P1 | Whether any Google account can register or email/domain allowlist applies. | Open to all; domain allowlist; manual approval. | Open to all at MVP unless business requires control. | Phase 2 |
| TBD-10 | **Admin MFA & approval policy** | P2 | Security posture for admin panel and sensitive actions. | No MFA at MVP; TOTP MFA; MFA + dual approval for critical actions. | At minimum define before production. | Pre-production |
| TBD-11 | **Initial language, currency, timezone defaults** | P1 | NFR-013 (UI language Bahasa Indonesia is TBD), currency (IDR assumed), timezone defaults. | id-ID + IDR + Asia/Jakarta; en; configurable. | Confirm defaults. | Phase 1 config, Phase 5 UI |
| GAP-23 / D-22 | **Privacy notice, retention, deletion policy** | P0 (pre-launch) | NFR-005; account deletion/anonymization lifecycle (SRS §5.1). | Define policy + anonymization job. | Required before production. | Phase 8 |
| GAP-20 / D-23 | **First Super Admin bootstrap** | P1 | No process defined for creating the first admin (chicken-and-egg). | Seed script with env key; one-time CLI; initial user promotion flow. | Seeded via protected CLI/seed + audit event. | Phase 2 |

## Platform & Infrastructure

| ID | Title | Priority | Impact | Options | Recommendation | Blocks |
|---|---|---|---|---|---|---|
| OD-03 / TBD-03 | **Video hosting/streaming provider** | P1 | Upload, transcoding, playback authorization, captions, cost (NFR-008). | Mux; Cloudflare Stream; Bunny; AWS IVS/MediaConvert+S3; embedding-only. | Abstract via media-asset interface; decide before Phase 5 playback. | Phase 5 video playback |
| OD-04 / TBD-04 | **Live mentoring provider** | P1 | Scheduling, attendance, recording, join-URL access (FR-TUTOR-003). | Zoom; Google Meet; link-only at MVP. | Link-only at MVP; integrate later. | Phase 6 |
| D-24 | **Email/notification delivery provider** | P1 | FR-NOTIF-001 (Should) needs a channel (in-app and/or email). | Resend; SES; Postmark; in-app only at MVP. | In-app at MVP + provider abstraction for email. | FR-NOTIF-001 phase |
| D-25 | **Hosting provider & deployment target** | P1 | Docker, environments (TechDoc §15), NFR-006 baseline. | VPS+Docker; container PaaS; cloud account. | Decide before Phase 8; any choice OK for local dev. | Phase 8 |
| GAP-22 / D-26 | **Session strategy (cookie vs token)** | P1 | Auth implementation across Next.js + NestJS (TechDoc §14 hints cookies). | HttpOnly cookie session (server-rendered friendly); JWT access+refresh. | Cookie session, given SSR-heavy Next.js frontend; final call in Phase 2 ADR. | Phase 2 |

## Technical (engineer-decidable — recorded as ADRs, listed for visibility)

| ID | Title | Decided in |
|---|---|---|
| DM-1 | Primary key strategy (UUID vs alternative) | Phase 1 ADR |
| DM-2 | Money representation (integer minor units vs NUMERIC) | Phase 1 ADR |
| DM-9 | Provider webhook event table design (GAP-10) | Phase 4 design |
| DM-7 | `media_assets` table design (GAP-14) | Phase 3 design |
| DM-8 | `class_schedules` vs `live_sessions` reconciliation (GAP-13) | Phase 3 design |
| GAP-09 | Order number format/generation | Phase 4 design |
