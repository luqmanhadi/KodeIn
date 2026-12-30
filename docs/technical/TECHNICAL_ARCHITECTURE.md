# Technical Architecture

| Field | Value |
|---|---|
| Document | Technical Architecture (canonical) |
| Version | 1.0.0 |
| Source | Docx Part III (TechDoc) §1–§5, §10, §12–§17; Master prompt §6 |
| Status | Baseline — proposed stack requires confirmation; providers TBD |

## 1. Architecture Principles

1. Start with a **modular monolith**; do not introduce microservices without a demonstrated scaling or ownership need.
2. Use **one identity model** across User Panel and Admin Panel.
3. Keep business rules and authorization enforcement in **backend services**.
4. Separate **sellable products/programs** from **reusable learning content**.
5. Separate **payment/order records** from **enrollment and entitlement records**.
6. Use provider **webhooks as the authoritative payment confirmation channel**.
7. Use managed object storage/video streaming and CDN for media delivery.
8. Keep all important state transitions **auditable and idempotent**.

## 2. Technology Stack

| Layer | Proposed technology | Notes |
|---|---|---|
| Frontend | Next.js + TypeScript | Public site and authenticated panels; may be one app with route groups or separate deployables. |
| UI | Tailwind CSS + shadcn/ui | Reusable component system and responsive layouts. |
| Backend | NestJS + TypeScript | Modular API and domain services. |
| API style | REST + OpenAPI | Versioned endpoints; documented request/response contracts. |
| Database | PostgreSQL | Transactional relational data. |
| ORM | Prisma | Schema migrations and typed database access. |
| Cache/Queue | Redis + BullMQ | Background jobs, retries, notification jobs, webhook follow-up. |
| Media storage | S3-compatible object storage | Private file storage; signed URLs for protected assets. |
| Video | Managed streaming provider (**TBD-03**) | Adaptive streaming, playback authorization, transcoding. |
| Authentication | Google OAuth 2.0 / OIDC | Internal session/token model after identity verification (**GAP-22**: cookie vs token not finalized). |
| Payment | Midtrans or Xendit (**TBD-02**) | Choose provider after commercial and technical evaluation. |
| Live session | Zoom / Google Meet integration (**TBD-04**) | Store session metadata and protected join URL. |
| Deployment | Docker; hosting provider **TBD** | Separate environment configuration for local, staging, production. |
| Testing | Jest/Vitest + API integration tests + Playwright | Test critical user and admin flows. |

> The stack is a **proposal**. Deviation requires a documented technical decision (ADR).

## 3. Logical Application Architecture

```text
[Browser]
   |-- Public Website
   |-- User Panel (Learner / Tutor / Instructor permissions)
   |-- Admin Panel
        |
        v
   [Backend API]  (NestJS modular monolith)
        +-- Identity & Access Module
        +-- User/Profile Module
        +-- Catalog Module
        +-- Program & Class Module
        +-- Course & Content Module
        +-- Order & Payment Module
        +-- Enrollment & Entitlement Module
        +-- Learning Progress Module
        +-- Tutor & Session Module
        +-- Notification Module
        +-- Reporting & Audit Module
        |
        +-- PostgreSQL
        +-- Redis / Background Queue (BullMQ)
        +-- Object Storage / Video Provider
        +-- Google OAuth
        +-- Payment Gateway
        +-- Email / Notification Provider (TBD — GAP: provider unselected)
        +-- Live Meeting Provider (TBD-04)
```

## 4. Application Panels & Route Structure (proposed)

```text
/                       # Public site
/programs               # Public catalog
/programs/:slug         # Public program detail
/login
/auth/callback
/checkout/:programOrClassId   # NOTE: purchase unit ambiguity — TBD-07 / GAP-11
/payment/result

/app                    # User Panel
  /dashboard
  /catalog
  /my-learning
  /my-learning/:enrollmentId
  /schedule
  /assignments
  /orders
  /profile

/admin                  # Admin Panel
  /dashboard
  /users
  /roles
  /programs
  /classes
  /courses
  /content
  /tutors
  /enrollments
  /orders
  /payments
  /reports
  /settings             # scope undefined — GAP-21
```

> **Route visibility is not a security boundary.** Every protected route and API operation must
> also be authorized server-side.

## 5. Domain Module Responsibilities

| Module | Responsibilities | Owns / manages |
|---|---|---|
| Identity & Access | Google identity mapping, sessions, roles, permissions, account status. | `users`, `external_identities`, `roles`, `permissions`, `user_roles`, `role_permissions`, sessions. |
| Catalog | Public listing, category, search, visibility. | `categories`, catalog queries; references programs/classes. |
| Program & Class | Program definition, class/batch configuration, schedules, capacity, tutor assignment. | `programs`, `classes`, `class_courses`, `class_tutors`, `class_schedules` *(referenced but not defined in data model — GAP-13)*. |
| Course & Content | Reusable courses, sections, lessons, resource metadata. | `courses`, `course_sections`, `lessons`, `lesson_resources`. |
| Commerce | Order, order items, price snapshots, payment attempts, refunds. | `orders`, `order_items`, `payments`, `refunds`. |
| Enrollment & Entitlement | Learner participation and access rights. | `enrollments`, `access_entitlements`. |
| Learning Progress | Lesson state, completion, progress calculations. | `lesson_progress`, `course_progress`. |
| Tutor Operations | Tutor assignment, attendance, feedback and session operations. | `class_tutors`, `live_sessions`, `session_attendance`, feedback. |
| Notification | In-app/email notification jobs and delivery status. | `notifications`, `notification_deliveries` *(tables implied, not in logical model — GAP-10b)*. |
| Audit & Reporting | Audit events and operational reporting. | `audit_logs`, reporting views/queries. |

## 6. Payment & Entitlement Integration

### 6.1 Recommended Flow (CONFIRMED as target design)

1. Client requests checkout for a class/program.
2. Backend validates: authenticated user; class is Published; registration is Open; capacity/seat policy permits purchase; price and currency are **server-derived**.
3. Backend creates Order + OrderItem price snapshot.
4. Backend creates Payment attempt with provider.
5. Client is redirected or presented with provider payment UI.
6. Provider sends webhook to backend.
7. Backend verifies provider signature/authenticity.
8. Backend stores provider event/idempotency reference.
9. Backend transitions Payment and Order to confirmed states.
10. Backend creates Enrollment and Entitlement in a database transaction **or via transactional outbox workflow**.
11. Notification is queued.
12. Reconciliation job checks unresolved paid orders and missing entitlements.

### 6.2 Idempotency & Reliability

- Persist provider event ID or a deterministic idempotency key and **enforce uniqueness**.
- Webhook handler acknowledges only after safely recording the event; downstream fulfillment may be asynchronous.
- Enrollment and entitlement creation must be **safe to retry**.
- Use transactional outbox or equivalent reliable event dispatch for payment-confirmed fulfillment.
- Implement a **scheduled reconciliation job** for paid orders without corresponding enrollment/entitlement.
- **Never trust client-supplied amount, price, user ID, or payment status.**

### 6.3 Refund & Revocation

Refund policy is **TBD-05**. The design must support refund records and entitlement state changes
without deleting historical enrollment/order data. Whether refund causes immediate revocation,
scheduled revocation, or manual review must be decided **before production**.

## 7. Media & Content Delivery

- Store media metadata in PostgreSQL; binary objects in object storage or a managed video platform.
- Private buckets for paid content; short-lived signed access URLs or provider playback tokens **after entitlement checks**.
- Never expose permanent private object URLs in public API responses.
- Validate file type, size, malware-scanning requirements, and upload authorization.
- Support CDN delivery for performance.
- TBD: video provider, transcoding profile, captions/subtitles, download policy, DRM requirements.

## 8. Notifications

| Event | Recipient | Channel (initial proposal) |
|---|---|---|
| Account created / login security | User | In-app/email as needed. |
| Order created | User | In-app/email. |
| Payment successful | User | In-app/email. |
| Payment failed/expired | User | In-app/email. |
| Enrollment activated | User | In-app/email. |
| Upcoming live session | Enrolled learners and assigned tutor | In-app/email; reminder cadence TBD. |
| New assignment / feedback | Enrolled learner | In-app/email. |

Email delivery provider is not selected (derived open decision D-10).

## 9. Environments

| Environment | Purpose | Data rules |
|---|---|---|
| Local | Developer workstation and local integration. | Synthetic/test data and sandbox credentials. |
| Development | Shared integration environment. | No production secrets or unrestricted production personal data. |
| Staging | Pre-release acceptance and payment sandbox tests. | Production-like configuration with test provider credentials. |
| Production | Live user and payment operations. | Secret management, backups, monitoring, access controls, and incident procedures required. |

## 10. Observability & Operations

- Structured application logs with request/correlation IDs.
- Error tracking for frontend and backend.
- Metrics: API latency, error rate, webhook processing, queue depth, payment success, enrollment fulfillment.
- Alerts: repeated webhook failures, paid order without entitlement, payment reconciliation mismatch, storage/video provider errors.
- Automated database backups and **tested** restore procedure.
- Operational admin view for failed/pending payment and fulfillment exceptions.

## 11. Testing Strategy

| Test level | Coverage |
|---|---|
| Unit | Price calculation, registration eligibility, status transitions, entitlement policy, permission policy. |
| Integration | Google identity mapping, order creation, payment webhook verification, enrollment fulfillment, storage authorization. |
| E2E | Browse → Google login → checkout → payment sandbox → My Learning → access lesson. |
| Admin E2E | Create program/class → configure price/schedule/tutor → publish → verify catalog listing. |
| Security | IDOR/resource access, role escalation, webhook forgery/replay, session handling, file upload validation. |
| Regression | Payment retry, duplicate webhook, closed registration, full class, refund/revocation policy once defined. |
