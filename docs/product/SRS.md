# SRS — Software Requirements Specification

| Field | Value |
|---|---|
| Document | Software Requirements Specification (SRS) |
| Version | 1.0.0 (canonical extraction) |
| Source | `docs/reference/Learning_Platform_Product_Documentation_v1.0.docx`, Part II |
| Status | Baseline — pending product-owner approval of open decisions |

> Status legend: **CONFIRMED** = requirement in source doc · **PROPOSED** = recommendation ·
> **TBD** = unresolved, must not be assumed. Priorities: **Must / Should / Could** as stated in source.
> Identified requirement gaps are listed in [Appendix A](#appendix-a--identified-requirement-gaps) and
> analyzed in [DOCUMENTATION_AUDIT.md](../DOCUMENTATION_AUDIT.md).

---

## 1. Purpose & Scope

This SRS defines observable system behavior for the initial paid-access learning platform.
Requirements are written to be convertible into development tasks and test cases.

## 2. Actors

| Actor | Description |
|---|---|
| Guest | Unauthenticated visitor. |
| Authenticated User | Google-authenticated user without necessarily having purchased a program. |
| Learner | User with active enrollment/entitlement. |
| Tutor | User assigned to one or more classes. |
| Instructor / Content Manager | User authorized to manage specified course content. |
| Admin | User with administrative permissions. |
| Super Admin | User with elevated administrative privileges (role/permission configuration, sensitive platform settings). *(Not listed in the source actor table — see GAP-01.)* |
| Payment Provider | External service that processes payment and sends payment status notifications. |
| System | Scheduled jobs / internal processes (reconciliation, registration-window transitions). *(Not listed in source — see GAP-02.)* |

## 3. Functional Requirements

### 3.1 Authentication & Identity (AUTH)

| ID | Requirement | Priority |
|---|---|---|
| FR-AUTH-001 | The system shall allow a user to authenticate using Google OAuth 2.0. | Must |
| FR-AUTH-002 | The system shall create or link one internal user identity to a verified Google identity. | Must |
| FR-AUTH-003 | The system shall maintain account status independently from authentication status. | Must |
| FR-AUTH-004 | The system shall not grant paid learning access solely because a user has authenticated. | Must |
| FR-AUTH-005 | The system shall support multiple roles per user. | Must |
| FR-AUTH-006 | The system shall enforce authorization on the backend for every protected operation. | Must |

### 3.2 Catalog (CAT)

| ID | Requirement | Priority |
|---|---|---|
| FR-CAT-001 | The system shall display only published programs/classes that are eligible for public display. | Must |
| FR-CAT-002 | The system shall allow guests to view public program details without purchasing. | Must |
| FR-CAT-003 | The program detail shall display learning outcomes, description, delivery mode, curriculum summary, tutor information where available, schedule, price, registration status, and terms. | Must |

### 3.3 Administration (ADM)

| ID | Requirement | Priority |
|---|---|---|
| FR-ADM-001 | Admin shall create, view, update, publish, unpublish, and archive programs/classes according to permission. | Must |
| FR-ADM-002 | Admin shall configure price, capacity, registration window, learning period, delivery mode, content mapping, and tutor assignments. | Must |
| FR-ADM-003 | The system shall prevent publication when mandatory program/class fields are missing. | Must |
| FR-ADM-004 | The system shall separate publication status from registration status. | Must |

### 3.4 Course & Content (COURSE)

| ID | Requirement | Priority |
|---|---|---|
| FR-COURSE-001 | Admin or authorized content manager shall create and manage courses, sections, lessons, and resources. | Must |
| FR-COURSE-002 | The system shall support lesson types including video, article, document, quiz, and assignment; quiz/assignment authoring may be Phase 2. | Must |
| FR-COURSE-003 | The system shall prevent unauthorized users from retrieving protected lesson content or media URLs. | Must |

### 3.5 Orders (ORDER)

| ID | Requirement | Priority |
|---|---|---|
| FR-ORDER-001 | The system shall require authentication before checkout. | Must |
| FR-ORDER-002 | The system shall create an order with immutable price snapshots for each purchased item. | Must |
| FR-ORDER-003 | The system shall validate program publication, registration window, capacity, and price before accepting checkout. | Must |
| FR-ORDER-004 | The system shall create a payment attempt linked to an order. | Must |

### 3.6 Payments (PAY)

| ID | Requirement | Priority |
|---|---|---|
| FR-PAY-001 | The system shall process payment provider callbacks/webhooks through a server endpoint. | Must |
| FR-PAY-002 | The system shall verify webhook authenticity using the provider's supported verification mechanism. | Must |
| FR-PAY-003 | The system shall handle duplicate and out-of-order webhook events safely. | Must |
| FR-PAY-004 | The system shall mark an order as paid only after trusted payment verification. | Must |
| FR-PAY-005 | The system shall not grant entitlement for pending, failed, expired, or unverified payments. | Must |

### 3.7 Enrollment & Entitlement (ENR)

| ID | Requirement | Priority |
|---|---|---|
| FR-ENR-001 | The system shall create enrollment automatically after successful verified payment. | Must |
| FR-ENR-002 | The system shall create entitlement records for the purchased program/class and applicable learning resources. | Must |
| FR-ENR-003 | The system shall make enrollment and entitlement creation idempotent. | Must |
| FR-ENR-004 | The system shall prevent a user from accessing resources outside their active entitlement. | Must |
| FR-ENR-005 | The system shall support manual admin enrollment/entitlement adjustment with audit logging and permission checks. | Should |

### 3.8 Learner Experience (LEARN)

| ID | Requirement | Priority |
|---|---|---|
| FR-LEARN-001 | The learner shall see purchased programs in My Learning. | Must |
| FR-LEARN-002 | The learner shall access lessons only when the relevant entitlement is active and within its access window. | Must |
| FR-LEARN-003 | The system shall record lesson progress and completion status. | Must |
| FR-LEARN-004 | The learner shall resume a lesson from the last saved position where applicable. | Should |

### 3.9 Tutor Operations (TUTOR)

| ID | Requirement | Priority |
|---|---|---|
| FR-TUTOR-001 | The system shall allow admin to assign active tutor users to classes. | Must |
| FR-TUTOR-002 | A tutor shall only view classes, learners, sessions, and submissions assigned to that tutor. | Must |
| FR-TUTOR-003 | The system shall support scheduled live sessions with start/end time and meeting URL or location. | Should |
| FR-TUTOR-004 | The system should record learner attendance for a live session. | Could |

> Note: the Learner and Tutor personas in the PRD describe attendance as a tutor capability,
> while FR-TUTOR-004 is priority *Could*. Treated as: **not required for MVP gate** (see GAP-03).

### 3.10 User Account (USER)

| ID | Requirement | Priority |
|---|---|---|
| FR-USER-001 | The user shall view and update permitted profile fields. | Must |
| FR-USER-002 | The user shall view order and payment history. | Must |

### 3.11 Admin Operations (ADMIN)

| ID | Requirement | Priority |
|---|---|---|
| FR-ADMIN-001 | The admin shall search and manage user accounts and role assignments according to permission. | Must |
| FR-ADMIN-002 | The admin shall view orders, payment statuses, enrollments, and basic operational reports. | Must |

### 3.12 Audit (AUDIT)

| ID | Requirement | Priority |
|---|---|---|
| FR-AUDIT-001 | The system shall record audit events for sensitive admin actions, payment status changes, role changes, and manual access grants/revocations. | Must |

### 3.13 Notifications (NOTIF)

| ID | Requirement | Priority |
|---|---|---|
| FR-NOTIF-001 | The system shall notify users about payment outcome and successful enrollment through at least an in-app or email channel. | Should |

## 4. Business Rules

Canonical business rules: [BUSINESS_RULES.md](BUSINESS_RULES.md) (BR-001 … BR-016).

## 5. State Models

> All status transitions must be implemented as **controlled backend state transitions**.
> Arbitrary status updates from client requests are forbidden.

### 5.1 User Account Status

| Status | Meaning |
|---|---|
| Active | Account may authenticate and use permitted features. |
| Suspended | Account access is restricted by admin/system policy. |
| Deleted/Anonymized | Handled per retention and privacy policy; **exact lifecycle TBD**. |

### 5.2 Program/Class Publication Status

| Status | Meaning |
|---|---|
| Draft | Not publicly visible; editable by authorized admin. |
| Published | Publicly visible subject to registration and visibility rules. |
| Archived | No longer promoted/available for new purchase; historical records retained. |

> GAP-04: source enumerates publication status only for classes; program status values are
> implicitly the same but not explicitly stated.

### 5.3 Registration Status

| Status | Meaning |
|---|---|
| Not Open | Registration start time not reached or admin has not opened registration. |
| Open | Eligible users may checkout while capacity remains. |
| Closed | Registration manually closed or registration end time passed. |
| Full | Capacity reached; no new enrollment accepted. |

> GAP-05: precedence and automation between admin-set status and time/capacity-derived status
> is not specified (e.g., admin sets Open but window has ended; auto-transition to Full/Closed).
> See OPEN_DECISIONS D-08.

### 5.4 Order, Payment, Enrollment & Entitlement Status

| Entity | Suggested statuses |
|---|---|
| Order | Pending Payment, Paid, Cancelled, Expired, Partially Refunded, Refunded. |
| Payment Attempt | Initiated, Pending, Succeeded, Failed, Expired, Cancelled, Reversed. |
| Enrollment | Pending, Active, Completed, Suspended, Cancelled. |
| Entitlement | Scheduled, Active, Expired, Revoked, Suspended. |

> GAP-06: trigger for Enrollment `Completed` is undefined (related TBD-12 certificates).
> GAP-07: when Entitlement is `Scheduled` vs `Active` depends on TBD-01 access policy.

## 6. Use Cases

| ID | Use Case | Actor | Precondition | Expected result |
|---|---|---|---|---|
| UC-01 | Browse catalog | Guest/User | Public website available | Eligible published programs are displayed. |
| UC-02 | View program detail | Guest/User | Program is publicly visible | User sees program information and registration status. |
| UC-03 | Sign in with Google | Guest | Google OAuth configured | Internal session is created and identity linked. |
| UC-04 | Purchase class | User | Authenticated; registration open; capacity available | Order and payment attempt are created. |
| UC-05 | Confirm payment | Payment Provider/System | Valid provider event received | Payment/order updated; enrollment and entitlement created once. |
| UC-06 | Access learning | Learner | Active entitlement | Authorized lesson is accessible. |
| UC-07 | Create class | Admin | Admin has class management permission | Draft class is saved with configured settings. |
| UC-08 | Publish class | Admin | Mandatory fields valid | Class becomes publicly visible. |
| UC-09 | Assign tutor | Admin | Tutor account active | Tutor is associated with class. |
| UC-10 | Review assigned learners | Tutor | Tutor assigned to class | Tutor sees only assigned class roster and learning data. |
| UC-11 | Close registration | Admin/System | Class exists | New purchases are blocked; existing entitlements remain governed by policy. |

## 7. Acceptance Criteria — Critical Flows

Canonical acceptance criteria with traceability: [ACCEPTANCE_CRITERIA.md](ACCEPTANCE_CRITERIA.md).

## 8. Non-Functional Requirements

| ID | Category | Requirement |
|---|---|---|
| NFR-001 | Security | All protected APIs must enforce server-side authentication and authorization. |
| NFR-002 | Security | OAuth secrets, payment secrets, and signing keys must be stored in secure environment/secret management, never committed to source control. |
| NFR-003 | Security | Payment webhook authenticity and idempotency must be enforced. |
| NFR-004 | Security | Sensitive admin actions must be audit logged. |
| NFR-005 | Privacy | Collect only necessary personal data; define privacy notice, retention, and deletion policy before production. |
| NFR-006 | Performance | Public catalog and program detail should be optimized for fast initial rendering; target metrics TBD after hosting baseline. |
| NFR-007 | Availability | Payment and enrollment workflows must recover safely from transient failures using retries and reconciliation. |
| NFR-008 | Scalability | Use object storage/CDN or managed streaming for large media; do not serve large video files through application processes. |
| NFR-009 | Maintainability | Use modular domain boundaries and automated tests for payment, access, and role rules. |
| NFR-010 | Compatibility | Responsive web experience for current desktop and mobile browsers. |
| NFR-011 | Observability | Structured logs and error monitoring for auth, payment, webhook, enrollment, and media access. |
| NFR-012 | Accessibility | Use semantic HTML, keyboard-accessible controls, labels, and sufficient contrast. |
| NFR-013 | Localization | Store timestamps in UTC and render in the user's configured timezone; initial UI language Bahasa Indonesia (**TBD-11 confirmation**). |

## 9. Validation & Error Handling

- Return consistent API error format with machine-readable code, human-readable message, and trace/correlation ID where appropriate.
- Validate all user input on the backend even if frontend validation exists.
- Do not expose stack traces, secrets, provider credentials, or internal database errors to users.
- Payment and enrollment errors must be recoverable and visible to admins through operational status.
- When payment is confirmed but enrollment creation fails, queue/retry the entitlement workflow and provide reconciliation visibility.

---

## Appendix A — Identified Requirement Gaps

These gaps were identified during the Phase 0 audit. They are **not** new requirements — they are
missing or under-specified areas that require product-owner or architectural clarification.
Full analysis: [DOCUMENTATION_AUDIT.md](../DOCUMENTATION_AUDIT.md) · Register: [OPEN_DECISIONS.md](../decisions/OPEN_DECISIONS.md).

| Gap ID | Summary | Blocking |
|---|---|---|
| GAP-01 | Super Admin missing from SRS actor table (present in TechDoc RBAC §9.2). | Phase 2 |
| GAP-02 | System actor (scheduled jobs: reconciliation, window transitions) undefined. | Phase 4 |
| GAP-03 | Attendance priority conflict: persona capability vs FR-TUTOR-004 (Could). | Phase 6 |
| GAP-04 | Program publication status values not explicitly enumerated. | Phase 3 |
| GAP-05 | Registration status precedence/automation rules undefined. | Phase 3/4 |
| GAP-06 | Enrollment `Completed` trigger undefined. | Phase 5+ |
| GAP-07 | Entitlement `Scheduled` → `Active` trigger depends on TBD-01. | Phase 4 |
| GAP-08 | Free-program enrollment flow not specified (BM-01 says free is configurable). | Phase 4 |
| GAP-09 | Order number format/generation unspecified. | Phase 4 |
| GAP-10 | No dedicated provider-webhook event table for replay protection/audit (only `payments.raw_event_reference`). | Phase 4 |
| GAP-11 | Purchase unit ambiguity: program vs class (BM-05, TBD-07, route `/checkout/:programOrClassId`, `order_items.item_type`). | Phase 3/4 |
| GAP-12 | Entitlement `resource_type` values not enumerated (program/class/course/lesson?). | Phase 4 |
| GAP-13 | `class_schedules` referenced in module table but not defined in the data model (only `live_sessions`). | Phase 3 |
| GAP-14 | `lessons.media_asset_id` references a media/assets table that is not defined. | Phase 3 |
| GAP-15 | API inventory missing endpoints required by FRs (user order list, admin users, admin courses/content, reports, categories, payments list, audit view, live-session learner endpoints). | Phase 3–5 |
| GAP-16 | Tutor/Live-session MVP boundary "Phase 2 / limited MVP" is vague. | Phase 6 |
| GAP-17 | Delivery mode enum values/combinations TBD (affects checkout validation). | Phase 3 |
| GAP-18 | Lesson preview (`is_preview`) serving rule for non-entitled users not specified as testable requirement. | Phase 5 |
| GAP-19 | Effective curriculum rule when both `program_courses` and `class_courses` exist (inheritance/priority) undefined. | Phase 3 |
| GAP-20 | First Admin bootstrap process (how the first Super Admin is created) unspecified. | Phase 2 |
| GAP-21 | Platform `/admin/settings` scope undefined (no requirements for settings content). | Post-MVP |
| GAP-22 | Session strategy (cookie session vs token) marked "where cookie-based auth is selected" — choice not finalized. | Phase 2 |
| GAP-23 | Privacy/retention/deletion policy required before production (NFR-005) but absent from Appendix B register. | Pre-production |
