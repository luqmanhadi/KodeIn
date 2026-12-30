# Requirements Traceability Matrix

| Field | Value |
|---|---|
| Document | Requirements Traceability |
| Version | 1.0.0 |
| Purpose | Trace business requirement → functional requirement → acceptance criteria → API area → database area → test area |

Traceability columns:
- **AC** = [ACCEPTANCE_CRITERIA.md](ACCEPTANCE_CRITERIA.md)
- **API** = [API_SPECIFICATION.md](../technical/API_SPECIFICATION.md)
- **DB** = [DATABASE_DESIGN.md](../technical/DATABASE_DESIGN.md)
- **TEST** = test level expected to verify (Unit/Integration/E2E/Security — see TECHNICAL_ARCHITECTURE §Testing)

## Authentication & Identity

| Requirement | Summary | AC | API | DB | TEST |
|---|---|---|---|---|---|
| FR-AUTH-001 | Google OAuth 2.0 sign-in | AC-AUTH-1 | `GET /auth/google`, `GET /auth/google/callback` | `users`, `external_identities` | Integration, E2E |
| FR-AUTH-002 | One internal identity per verified Google subject | AC-AUTH-2 | `/auth/google/callback` | `external_identities` (unique provider+subject) | Integration |
| FR-AUTH-003 | Account status independent from auth | AC-AUTH-4 | `/me`, admin user status | `users.status` | Integration |
| FR-AUTH-004 | Login ≠ paid access | AC-AUTH-3 | all content APIs | `access_entitlements` | Security, E2E |
| FR-AUTH-005 | Multiple roles per user | AC-4-2 | `/me`, admin roles | `user_roles` | Integration |
| FR-AUTH-006 | Backend authorization everywhere | AC-5 | all protected APIs | — | Security |

## Catalog & Content

| Requirement | Summary | AC | API | DB | TEST |
|---|---|---|---|---|---|
| FR-CAT-001 | Only published offerings public | AC-CAT-2 | `GET /programs`, `GET /programs/:slug`, `GET /classes/:id` | `programs.status`, `classes.publication_status` | Integration, E2E |
| FR-CAT-002 | Guest detail view | AC-4-1 | `GET /programs/:slug` | — | E2E |
| FR-CAT-003 | Program detail fields | AC-4-1 | `GET /programs/:slug` | `programs`, `classes`, `class_tutors` | Integration |
| FR-COURSE-001 | Manage courses/sections/lessons/resources | — | admin content APIs *(GAP-15)* | `courses`, `course_sections`, `lessons`, `lesson_resources` | Integration |
| FR-COURSE-002 | Lesson types (video/article/document/quiz/assignment) | — | content APIs | `lessons.lesson_type` | Unit |
| FR-COURSE-003 | Protected lesson content/URLs | AC-5-2 | `GET /learning/:enrollmentId/lessons/:lessonId` | `access_entitlements`, `lesson_resources` | Security |

## Administration

| Requirement | Summary | AC | API | DB | TEST |
|---|---|---|---|---|---|
| FR-ADM-001 | Program/class lifecycle | AC-3, AC-4-7 | `POST /admin/programs`, `POST /admin/classes`, `PATCH /admin/classes/:id`, publish/close endpoints | `programs`, `classes` | Integration, E2E |
| FR-ADM-002 | Class configuration | AC-4-7 | `POST /admin/classes`, `PATCH /admin/classes/:id` | `classes`, `class_courses`, `class_tutors` | Integration |
| FR-ADM-003 | Publish validation | AC-CAT-1 | `POST /admin/classes/:id/publish` | `classes` | Unit, Integration |
| FR-ADM-004 | Publication ≠ registration status | AC-CAT-2/3 | class APIs | `classes.publication_status`, `classes.registration_status` | Unit |
| FR-ADMIN-001 | User & role management | AC-5-6 | admin users APIs *(GAP-15)* | `users`, `user_roles` | Security |
| FR-ADMIN-002 | Orders/payments/enrollments/reports view | — | `GET /admin/orders`, `GET /admin/enrollments`, reports *(GAP-15)* | `orders`, `payments`, `enrollments` | Integration |

## Commerce

| Requirement | Summary | AC | API | DB | TEST |
|---|---|---|---|---|---|
| FR-ORDER-001 | Auth before checkout | AC-4-3 | `POST /checkout` | `orders` | Security, E2E |
| FR-ORDER-002 | Immutable price snapshot | AC-PAY-1 | `POST /checkout` | `order_items` snapshots | Unit, Integration |
| FR-ORDER-003 | Validate publication/window/capacity/price | AC-CAT-3, AC-PAY-1 | `POST /checkout` | `classes` | Unit, Integration, Security |
| FR-ORDER-004 | Payment attempt per order | AC-PAY-1 | `POST /checkout` | `payments` | Integration |
| FR-PAY-001 | Server webhook endpoint | AC-PAY-2 | `POST /webhooks/payments/:provider` | *(GAP-10: event table)* | Integration |
| FR-PAY-002 | Webhook authenticity | AC-5-8 | webhook endpoint | provider secrets | Security |
| FR-PAY-003 | Duplicate/out-of-order safe | AC-PAY-3, AC-5-4 | webhook endpoint | idempotency key, *(GAP-10)* | Integration |
| FR-PAY-004 | Paid only after verification | AC-PAY-2, AC-4-4 | webhook endpoint | `orders.status`, `payments.status` | Integration |
| FR-PAY-005 | No entitlement for unverified payment | AC-PAY-4 | content APIs | `access_entitlements` | Security |

## Enrollment & Access

| Requirement | Summary | AC | API | DB | TEST |
|---|---|---|---|---|---|
| FR-ENR-001 | Auto enrollment after verified payment | AC-PAY-2 | fulfillment worker | `enrollments` | Integration |
| FR-ENR-002 | Entitlement records for purchase | AC-PAY-2 | fulfillment worker | `access_entitlements` | Integration |
| FR-ENR-003 | Idempotent creation | AC-PAY-3 | fulfillment worker | unique constraints | Integration |
| FR-ENR-004 | No access outside active entitlement | AC-PAY-4, AC-5-3 | `GET /learning/...` | `access_entitlements` | Security |
| FR-ENR-005 | Manual admin grant/revoke (audited) | — | `POST /admin/enrollments/:id/revoke` | `enrollments`, `access_entitlements`, `audit_logs` | Security |

## Learner Experience

| Requirement | Summary | AC | API | DB | TEST |
|---|---|---|---|---|---|
| FR-LEARN-001 | My Learning shows purchases | AC-PAY-5 | `GET /me/learning` | `enrollments` | E2E |
| FR-LEARN-002 | Access within entitlement window | AC-5-3 | `GET /learning/...` | `access_entitlements.starts_at/expires_at` | Security |
| FR-LEARN-003 | Lesson progress recording | AC-4-… (progress) | `POST /learning/.../progress` | `lesson_progress`, `course_progress` | Integration |
| FR-LEARN-004 | Resume from last position | — | progress API | `lesson_progress.last_position_seconds` | Integration |
| FR-USER-001 | Profile fields | — | `GET/PATCH /me` | `users` | Integration |
| FR-USER-002 | Order/payment history | — | `GET /orders/:id`, list *(GAP-15)* | `orders`, `payments` | Integration |

## Tutor & Instructor

| Requirement | Summary | AC | API | DB | TEST |
|---|---|---|---|---|---|
| FR-TUTOR-001 | Admin assigns tutors | AC-4-8 | `POST /admin/classes/:id/tutors` | `class_tutors` | Integration |
| FR-TUTOR-002 | Tutor sees only assigned data | AC-4-9 | `GET /tutor/classes` | `class_tutors` | Security |
| FR-TUTOR-003 | Scheduled live sessions | — | sessions APIs *(GAP-15)* | `live_sessions` | Integration |
| FR-TUTOR-004 | Attendance (Could) | — | attendance APIs | `session_attendance` | Integration |

## Governance

| Requirement | Summary | AC | API | DB | TEST |
|---|---|---|---|---|---|
| FR-AUDIT-001 | Audit sensitive actions | AC-4-11 | audit APIs *(GAP-15)* | `audit_logs` | Integration |
| FR-NOTIF-001 | Payment/enrollment notifications | — | notification jobs | `notifications` *(table implied, not in logical model — GAP-10 note)* | Integration |
| NFR-001…013 | Non-functional | AC-4-12 | all | all | per level |
| BR-001…BR-016 | Business rules | AC-1…AC-4 | per domain | per domain | per level |
