# Database Design

| Field | Value |
|---|---|
| Document | Database Design — Logical Model (canonical) |
| Version | 1.0.0 |
| Source | Docx Part III §6 (Initial Logical Data Model), §7 (Relationships), §8 (Critical Data Decisions) |
| Status | Logical baseline. Physical schema, column types, indexes, and constraints are finalized during Phase 3/4 detailed design. |

## 1. Conventions

| Topic | Decision | Status |
|---|---|---|
| Primary keys | UUID or another consistently selected opaque key strategy | **TBD — must be finalized before first migration** (Codex Guide §7.1) |
| Timestamps | Store UTC; retain IANA timezone identifiers for scheduled classes | CONFIRMED |
| Monetary values | Decimal/integer **minor units**; never floating-point; explicit currency code (e.g., IDR) | CONFIRMED (representation detail decided in Phase 1 ADR) |
| Deletion | Soft delete/archive for entities referenced by financial or academic history; never hard-delete order/enrollment records | CONFIRMED |
| Binary media | Never stored in PostgreSQL; object storage/video provider | CONFIRMED |
| Card data | Never stored | CONFIRMED |
| Migrations | Prisma migrations; production schema never modified manually | CONFIRMED |

## 2. Identity & Authorization

| Table | Important fields / relationships |
|---|---|
| `users` | `id` (PK), `email`, `display_name`, `avatar_url`, `status`, `created_at`, `updated_at`. |
| `external_identities` | `id` (PK), `user_id` (FK), `provider`, `provider_subject`, `provider_email`, `created_at`. **Unique(`provider`, `provider_subject`).** |
| `roles` | `id` (PK), `code`, `name`, `description`. |
| `permissions` | `id` (PK), `code`, `description`. |
| `user_roles` | `user_id` (FK), `role_id` (FK), `assigned_by`, `assigned_at`. **Unique(`user_id`, `role_id`).** |
| `role_permissions` | `role_id` (FK), `permission_id` (FK). **Unique(`role_id`, `permission_id`).** |
| `audit_logs` | `id`, `actor_user_id`, `action`, `entity_type`, `entity_id`, `before_data`, `after_data`, `ip_address`, `created_at`. |

## 3. Learning Content

| Table | Important fields / relationships |
|---|---|
| `categories` | `id`, `parent_id` (nullable), `name`, `slug`, `status`. |
| `programs` | `id`, `title`, `slug`, `description`, `outcomes`, `category_id`, `status`, `created_by`. |
| `courses` | `id`, `title`, `slug`, `description`, `status`, `owner_user_id` (nullable). |
| `program_courses` | `program_id`, `course_id`, `sort_order`, `required_flag`. |
| `classes` | `id`, `program_id`, `name`, `delivery_mode`, `registration_status`, `publication_status`, `capacity`, `registration_start_at`, `registration_end_at`, `starts_at`, `ends_at`, `timezone`, `price_amount`, `currency`, `content_access_policy`. |
| `class_courses` | `class_id`, `course_id`, `sort_order`, `availability_start_at`, `availability_end_at`. |
| `course_sections` | `id`, `course_id`, `title`, `sort_order`. |
| `lessons` | `id`, `section_id`, `title`, `lesson_type`, `content_body`, `media_asset_id` (nullable), `duration_seconds`, `sort_order`, `is_preview`. |
| `lesson_resources` | `id`, `lesson_id`, `resource_type`, `storage_key`/url, `filename`, `access_level`. |

> **GAP-14:** `lessons.media_asset_id` references a media/assets table that is **not defined**
> in the source logical model. A `media_assets` table (id, owner, storage_key, mime_type,
> size_bytes, status, checksum, created_by, …) must be designed in Phase 3.
> **GAP-13:** `class_schedules` is referenced in the module-responsibility table but has no
> definition here; only `live_sessions` exists. Reconcile during Phase 3 design.
> **TBD-07:** `price_amount`/`currency` currently sit on `classes` while price ownership is an
> open decision — schema may change when TBD-07 is decided.

## 4. Tutor & Schedule

| Table | Important fields / relationships |
|---|---|
| `class_tutors` | `class_id`, `tutor_user_id`, `assignment_type` *(values undefined — e.g., lead/assistant; define in Phase 3)*, `assigned_at`. |
| `live_sessions` | `id`, `class_id`, `title`, `description`, `starts_at`, `ends_at`, `timezone`, `meeting_provider`, `meeting_url`, `status` *(enum values undefined)*. |
| `session_attendance` | `id`, `live_session_id`, `learner_user_id`, `attendance_status`, `marked_by`, `marked_at`. |

## 5. Commerce & Access

| Table | Important fields / relationships |
|---|---|
| `orders` | `id`, `user_id`, `order_number` *(format/generation unspecified — GAP-09)*, `status`, `subtotal_amount`, `discount_amount`, `total_amount`, `currency`, `created_at`, `paid_at`. |
| `order_items` | `id`, `order_id`, `item_type`, `item_id`, `class_id` (nullable), `item_name_snapshot`, `unit_price`, `quantity`, `discount_amount`, `total_amount`. |
| `payments` | `id`, `order_id`, `provider`, `provider_transaction_id`, `provider_reference`, `amount`, `currency`, `status`, `idempotency_key`, `paid_at`, `raw_event_reference`. |
| `refunds` | `id`, `payment_id`, `amount`, `reason`, `status`, `provider_refund_id`, `created_at`. |
| `enrollments` | `id`, `user_id`, `class_id`, `order_item_id`, `status`, `enrolled_at`, `completed_at`. **Unique(`user_id`, `class_id`) unless repeat enrollment policy differs (TBD-08).** |
| `access_entitlements` | `id`, `user_id`, `resource_type` *(allowed values not enumerated — GAP-12)*, `resource_id`, `enrollment_id`, `status`, `starts_at`, `expires_at`, `granted_by`, `revoked_at`. |

> Notes:
> - The `payments` table semantically stores **payment attempts** (status set includes
>   Initiated/Pending/Succeeded/…). One order → N payment attempts (orders 1—N payments).
> - **GAP-10:** TechDoc §10.2 requires persisting provider event IDs with enforced uniqueness.
>   The logical model has no dedicated `payment_events`/`webhook_events` table; a single
>   `raw_event_reference` column on `payments` is insufficient for out-of-order/duplicate
>   event audit and replay protection. Add an append-only provider-events table in Phase 4.
> - **GAP-10b:** Notification module owns `notifications`, `notification_deliveries` tables that
>   are not present in the logical model — design in the phase implementing FR-NOTIF-001.

## 6. Learning Progress & Assessment

| Table | Important fields / relationships | Scope |
|---|---|---|
| `lesson_progress` | `id`, `user_id`, `lesson_id`, `enrollment_id`, `status`, `progress_percent`, `last_position_seconds`, `started_at`, `completed_at`, `updated_at`. | MVP |
| `course_progress` | `id`, `user_id`, `course_id`, `enrollment_id`, `completed_lessons`, `total_lessons`, `progress_percent`, `updated_at`. | MVP (denormalized aggregate — define recalculation strategy) |
| `assignments` | `id`, `lesson_id`, `title`, `instructions`, `due_at`, `max_score`, `status`. | Phase 2 |
| `assignment_submissions` | `id`, `assignment_id`, `user_id`, `enrollment_id`, `submission_text`, `file_reference`, `submitted_at`, `status`. | Phase 2 |
| `assignment_reviews` | `id`, `submission_id`, `reviewer_user_id`, `score`, `feedback`, `reviewed_at`. | Phase 2 |
| `quizzes` | `id`, `lesson_id`, `title`, `passing_score`, `attempt_limit`, `settings_json`. | Phase 2 |
| `quiz_questions` | `id`, `quiz_id`, `question_type`, `question_text`, `points`, `sort_order`. | Phase 2 |
| `quiz_attempts` | `id`, `quiz_id`, `user_id`, `enrollment_id`, `score`, `status`, `started_at`, `submitted_at`. | Phase 2 |

## 7. Key Relationships

```text
users 1---N external_identities
users N---N roles                      (via user_roles)
roles N---N permissions                (via role_permissions)

programs 1---N classes
programs N---N courses                 (via program_courses)
classes N---N courses                  (via class_courses)
courses 1---N course_sections
course_sections 1---N lessons

classes N---N tutors/users             (via class_tutors)
classes 1---N live_sessions
classes 1---N enrollments
users 1---N enrollments
enrollments 1---N access_entitlements
enrollments 1---N lesson_progress

users 1---N orders
orders 1---N order_items
orders 1---N payments
order_items 1---0..1 enrollment        (for class purchase; exact cardinality may vary by product type)
```

## 8. Required Indexes & Constraints (from Codex Guide §7)

- **Unique constraints:** provider identity (`provider`, `provider_subject`); role assignment (`user_id`,`role_id`); provider event IDs / idempotency keys; enrollment uniqueness as policy permits (TBD-08).
- **Indexes for common filters:** `status`, `slug`, `user_id`, `class_id`, `order_number`, `provider_transaction_id`, registration dates.
- **Foreign keys** on all relationships.
- Exact index set finalized with query patterns during physical design (Phases 3–4).

## 9. Open Data-Model Items

| ID | Item | Affects |
|---|---|---|
| DM-1 | PK strategy (UUID vs alternative) | First migration (Phase 1/2) |
| DM-2 | Money representation (integer minor units vs NUMERIC) | Phase 1 ADR |
| DM-3 | Price ownership: program vs class (TBD-07) | `classes`, checkout |
| DM-4 | Purchase unit & `order_items.item_type` values (GAP-11) | `order_items`, fulfillment |
| DM-5 | Entitlement `resource_type` enumeration (GAP-12) | `access_entitlements`, access checks |
| DM-6 | Enrollment uniqueness scope (TBD-08) | `enrollments` constraint |
| DM-7 | `media_assets` table design (GAP-14) | Phase 3 |
| DM-8 | `class_schedules` vs `live_sessions` reconciliation (GAP-13) | Phase 3 |
| DM-9 | Provider event table for webhook idempotency (GAP-10) | Phase 4 |
| DM-10 | Delivery mode enum values (GAP-17) | `classes.delivery_mode` |
| DM-11 | Notification tables design (GAP-10b) | FR-NOTIF-001 phase |
| DM-12 | `content_access_policy` structure (TBD-01) | `classes`, entitlement dates |
