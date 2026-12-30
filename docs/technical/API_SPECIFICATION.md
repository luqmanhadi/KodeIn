# API Specification

| Field | Value |
|---|---|
| Document | API Specification — Inventory & Conventions (canonical) |
| Version | 1.0.0 |
| Source | Docx Part III §11 (API Conventions & Endpoint Inventory) |
| Status | Baseline inventory. Endpoint-level OpenAPI contract is produced per implementation phase. |

## 1. Conventions

- Base path: **`/api/v1`**.
- JSON request/response payloads; consistent error envelopes; pagination; validation; OpenAPI documentation.
- DTO/schema validation for **all** write endpoints.
- Pagination for list endpoints; **default and maximum page sizes must be defined** (TBD values, set in Phase 1/3).
- Server-side filtering and sorting with **allowlisted fields**.
- Consistent HTTP status codes and domain error codes.
- Do not expose internal database IDs where public opaque IDs/slugs are more appropriate.
- Document authentication, required permissions, and resource ownership for every protected endpoint.

### Error Envelope (example, CONFIRMED)

```json
{
  "error": {
    "code": "CLASS_REGISTRATION_CLOSED",
    "message": "Registration for this class is currently closed.",
    "details": {},
    "traceId": "request-correlation-id"
  }
}
```

## 2. Endpoint Inventory (from source — PROPOSED baseline)

### Public

| Method | Endpoint | Purpose / access |
|---|---|---|
| GET | `/api/v1/programs` | Public catalog with filters and pagination. |
| GET | `/api/v1/programs/:slug` | Public program detail. |
| GET | `/api/v1/classes/:id` | Public class detail and registration status. *(Uses internal ID — conflicts with opaque-ID rule; add class slug in design.)* |

### Authentication

| Method | Endpoint | Purpose / access |
|---|---|---|
| GET | `/api/v1/auth/google` | Start Google OAuth flow. |
| GET | `/api/v1/auth/google/callback` | OAuth callback. |
| POST | `/api/v1/auth/logout` | Authenticated session logout. |
| GET | `/api/v1/me` | Current user and effective roles. |

### Learner

| Method | Endpoint | Purpose / access |
|---|---|---|
| GET | `/api/v1/me/learning` | Current user's active/relevant enrollments. |
| POST | `/api/v1/checkout` | Create order/payment attempt. |
| GET | `/api/v1/orders/:id` | Own order detail. |
| GET | `/api/v1/learning/:enrollmentId/lessons/:lessonId` | Access-controlled lesson detail. |
| POST | `/api/v1/learning/:enrollmentId/lessons/:lessonId/progress` | Save lesson progress. |

### Tutor

| Method | Endpoint | Purpose / access |
|---|---|---|
| GET | `/api/v1/tutor/classes` | Tutor's assigned classes. |

### Webhooks

| Method | Endpoint | Purpose / access |
|---|---|---|
| POST | `/api/v1/webhooks/payments/:provider` | Provider webhook; signature verified. |

### Admin

| Method | Endpoint | Purpose / access |
|---|---|---|
| POST | `/api/v1/admin/programs` | Admin create program. |
| POST | `/api/v1/admin/classes` | Admin create class. |
| PATCH | `/api/v1/admin/classes/:id` | Admin update class. |
| POST | `/api/v1/admin/classes/:id/publish` | Publish class after validation. |
| POST | `/api/v1/admin/classes/:id/close-registration` | Close registration. |
| POST | `/api/v1/admin/classes/:id/tutors` | Assign tutor. |
| GET | `/api/v1/admin/orders` | Admin order search. |
| GET | `/api/v1/admin/enrollments` | Admin enrollment search. |
| POST | `/api/v1/admin/enrollments/:id/revoke` | Controlled access revocation. |

## 3. Inventory Gaps (audit finding GAP-15)

The following endpoints are **required by documented requirements** but missing from the source
inventory. They must be added during the owning phase's detailed design (naming subject to
final REST review):

| Missing endpoint group | Required by |
|---|---|
| `GET /api/v1/orders` (own order history) | FR-USER-002 |
| `GET /api/v1/admin/users` + user status/role management | FR-ADMIN-001, FR-AUTH-005 |
| Admin courses/sections/lessons/resources CRUD | FR-COURSE-001 |
| `GET /api/v1/admin/payments`, refunds view | FR-ADMIN-002 |
| Reports endpoints (sales, enrollment, operations) | FR-ADMIN-002, PRD Reporting (basic MVP) |
| Categories CRUD + public filter support | Catalog module, `categories` table |
| Learner schedule / live-session listing + join-link access | FR-TUTOR-003, `/app/schedule` route |
| Tutor roster/learners + sessions endpoints | FR-TUTOR-002/003 |
| Audit log view (admin) | FR-AUDIT-001 |
| Lesson preview access for non-entitled users (`is_preview`) | `lessons.is_preview`, GAP-18 |
| `GET /api/v1/me/learning/:enrollmentId` (enrollment/curriculum detail) | `/app/my-learning/:enrollmentId` route |
| Profile update (`PATCH /me`) | FR-USER-001 |
| Class listing under program (catalog display) | FR-CAT-003 |

## 4. Cross-Cutting API Rules

- Every protected endpoint declares: authentication requirement, required permission(s), resource-ownership rule.
- State transitions are never directly client-writable; transitions occur via dedicated endpoints/workers.
- Webhook endpoint: signature verification, replay protection, idempotent processing; acknowledge only after persisting the event.
- Error codes: machine-readable domain codes (e.g., `CLASS_REGISTRATION_CLOSED`), consistent envelope, trace ID.
