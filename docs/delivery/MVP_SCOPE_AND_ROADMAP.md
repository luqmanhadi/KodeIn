# MVP Scope & Roadmap

| Field | Value |
|---|---|
| Document | MVP Scope & Release Roadmap (canonical) |
| Version | 1.0.0 |
| Source | Docx PRD §5, §9, §13; Appendix C |
| Status | Baseline |

## 1. MVP Definition

The MVP is a **paid-access learning platform**: Google-authenticated users can browse published
offerings, purchase access through a configured payment provider, and consume entitled learning
content with progress tracking. Admins operate the full catalog/class/order lifecycle.

## 2. Module Matrix

| Module | User Panel | Admin Panel | Release |
|---|---|---|---|
| Authentication & Profile | Google sign-in, profile, account settings | User lookup, account status, role assignment | **MVP** |
| Catalog & Program Detail | Browse, search/filter, view detail | Create/edit/publish programs and classes | **MVP** |
| Course & Content | View authorized lessons and resources | Manage courses, sections, lessons, resources | **MVP** |
| Checkout & Payment | Checkout, payment status, order history | View orders and payment status | **MVP** |
| Enrollment & Entitlement | My Learning and access status | Enrollment lookup and controlled access adjustment | **MVP** |
| Learning Experience | Video, document, lesson completion, progress | Content management and progress monitoring | **MVP** |
| Reporting | Personal learning progress | Sales, enrollment, learning operations | **Basic MVP** |
| Tutor & Live Session | View assigned sessions and join links | Assign tutors and schedule sessions | **Phase 1.1 / limited MVP** (boundary TBD — GAP-16) |
| Assignment & Quiz | Submit tasks and complete quizzes | Create assessment and review submissions | Phase 2 |
| Certificate | View/download certificate if eligible | Configure and issue certificates | Phase 2 |
| Subscription & Bundles | Manage recurring access | Manage plans and bundles | Later |

## 3. Release Strategy

| Release | Scope |
|---|---|
| **MVP / Phase 1** | Google login, user/admin panels, RBAC, catalog, program/class setup, course/content management, paid checkout, payment verification, enrollment, entitlement, My Learning, lesson progress, basic order/admin reporting. |
| **Phase 1.1** | Tutor assignment, live session scheduling and join links, attendance, notifications, operational improvements. |
| **Phase 2** | Assignments, quizzes, grading, certificates, learning analytics, richer tutor tools. |
| **Phase 3** | Subscriptions, bundles, external instructor marketplace, commission/payout, affiliate, corporate learning, advanced recommendations. |

## 4. Explicit Non-Goals (Initial Release)

Native mobile apps · open instructor marketplace with self-service onboarding and automated
payouts · custom video conferencing infrastructure · AI tutor/AI-generated learning paths ·
affiliate/referral marketplace · gamification/social feed · multi-tenant corporate LMS.

## 5. MVP Acceptance Gate

The MVP is **not** releasable until all gate criteria in
[ACCEPTANCE_CRITERIA.md §AC-4](../product/ACCEPTANCE_CRITERIA.md#ac-4-mvp-acceptance-gate-source-appendix-c--the-release-gate)
pass, including automated test coverage for authentication, authorization, payment webhook,
enrollment, and content access.

## 6. Production Blockers (must be decided before real-money launch)

| Decision | Register ID |
|---|---|
| Payment gateway + supported payment methods | TBD-02 |
| Refund/cancellation policy (incl. entitlement revocation) | TBD-05 |
| Post-class content access duration | TBD-01 |
| Video hosting/playback provider | TBD-03 |
| Live mentoring provider | TBD-04 |
| Seat reservation during pending payment | TBD-06 |
| Privacy notice, retention, deletion policy | GAP-23 |
| Google account registration restrictions | OD-09 |
| Admin MFA policy | TBD-10 |
| Language/currency/timezone defaults | TBD-11 |

Sandbox/demo operation is possible before TBD-02 is final if the payment integration is isolated
behind a provider interface; real production payments are blocked until TBD-02 is confirmed.
