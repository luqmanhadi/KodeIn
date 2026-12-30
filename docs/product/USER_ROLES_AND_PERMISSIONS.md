# User Roles & Permissions

| Field | Value |
|---|---|
| Document | Roles & Permission Matrix (canonical) |
| Version | 1.0.0 |
| Source | Docx Part II §2 (Actors), Part III §9.2–9.3 (RBAC); TechDoc module table |
| Status | Baseline — Tutor/Instructor distinction pending decision (**TBD-09**) |

## 1. Principles

- **Authentication** verifies who the user is (Google OAuth/OIDC). **Authorization** determines what the authenticated user may do.
- **One identity model** across User Panel and Admin Panel. A user may hold multiple roles; no separate identity per role.
- Roles are **bundles of permissions**. Permissions are enforced **only in backend guards/policies** — hiding frontend menus is not authorization.
- Data access is additionally scoped by **ownership/assignment** (e.g., tutor → assigned classes only; learner → own entitlements only).

## 2. Roles

| Role | Panel | Description |
|---|---|---|
| Guest | Public | Unauthenticated visitor; public catalog only. |
| LEARNER | User Panel | Catalog, checkout, own orders, own enrollments, entitled learning content, own progress. |
| TUTOR | User Panel | Assigned classes, assigned learner roster, assigned live sessions, attendance and assessment review as granted. |
| INSTRUCTOR | User Panel | Assigned course/content authoring and course-level learner analytics as granted. |
| ADMIN | Admin Panel | User, program, class, course, tutor, enrollment, order, and operational management according to permissions. |
| SUPER_ADMIN | Admin Panel | Role/permission configuration and sensitive platform settings. Higher privileges than ADMIN. |

> **TBD-09:** whether Tutor and Instructor are distinct roles in the MVP is an open decision.
> The source RBAC table treats them as distinct (Tutor = delivery/mentoring; Instructor =
> content ownership/authoring). The permission matrix below reflects that proposed distinction
> and must be re-confirmed. The master prompt requires their permission differences to be
> explicitly documented — this document is that record of the **proposed** distinction.

## 3. Permission Model (proposed, from TechDoc §9.2)

Permission naming: `resource.action`. Non-exhaustive starting set named in source:

`program.read`, `program.create`, `program.publish`, `class.manage`, `user.role.assign`,
`order.read`, `enrollment.grant`, `enrollment.revoke`, `content.manage`, `report.view`.

Additional permissions required by documented requirements (derived — must be confirmed during
Phase 2 RBAC implementation): `course.manage`, `lesson.manage`, `user.read`, `user.suspend`,
`payment.read`, `audit.read`, `session.manage`, `attendance.mark`, `submission.review`,
`progress.read.assigned`, `entitlement.grant`, `entitlement.revoke`, `settings.manage`.

## 4. Permission Matrix (proposed)

Legend: ✅ granted (within assignment/ownership scope) · ⛔ not granted · TBD decision pending.

| Capability | Guest | LEARNER | TUTOR | INSTRUCTOR | ADMIN | SUPER_ADMIN |
|---|---|---|---|---|---|---|
| Browse public catalog / program detail | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| Google sign-in / profile management | ✅ (post-auth) | ✅ | ✅ | ✅ | ✅ | ✅ |
| Checkout / create order | ⛔ | ✅ | ✅ | ✅ | ✅ | ✅ |
| View own orders / payment history | ⛔ | ✅ | ✅ | ✅ | ✅ | ✅ |
| Access entitled lessons / resources | ⛔ | ✅ (entitlement) | ✅ (entitlement) | ✅ (entitlement) | ✅ (entitlement) | ✅ (entitlement) |
| Track own progress | ⛔ | ✅ | ✅ | ✅ | ✅ | ✅ |
| View assigned classes | ⛔ | ⛔ | ✅ | ✅ (assigned courses) | ✅ | ✅ |
| View assigned learner roster | ⛔ | ⛔ | ✅ | ⛔ (unless granted) | ✅ | ✅ |
| View assigned sessions / join links | ⛔ | ✅ (enrolled) | ✅ | ⛔ (unless granted) | ✅ | ✅ |
| Mark attendance (FR-TUTOR-004, Could) | ⛔ | ⛔ | ✅ (if enabled) | ⛔ | ✅ | ✅ |
| Review submissions / give feedback (Phase 2) | ⛔ | ⛔ | ✅ (assigned classes) | ⛔ (unless granted) | ✅ | ✅ |
| Author/maintain assigned courses, sections, lessons | ⛔ | ⛔ | ⛔ | ✅ | ✅ | ✅ |
| View course-level learner analytics (as granted) | ⛔ | ⛔ | ⛔ | ✅ (assigned) | ✅ | ✅ |
| Create/update/publish/archive programs | ⛔ | ⛔ | ⛔ | ⛔ | ✅ | ✅ |
| Create/configure classes (price, capacity, window) | ⛔ | ⛔ | ⛔ | ⛔ | ✅ | ✅ |
| Assign tutors to classes | ⛔ | ⛔ | ⛔ | ⛔ | ✅ | ✅ |
| Manage courses/sections/lessons platform-wide | ⛔ | ⛔ | ⛔ | ⛔ | ✅ | ✅ |
| Search/manage user accounts | ⛔ | ⛔ | ⛔ | ⛔ | ✅ | ✅ |
| Assign/revoke user roles | ⛔ | ⛔ | ⛔ | ⛔ | ✅ (per permission) | ✅ |
| Manual enrollment / entitlement grant & revoke (audited) | ⛔ | ⛔ | ⛔ | ⛔ | ✅ | ✅ |
| View orders & payment statuses | ⛔ | own only | own only | own only | ✅ | ✅ |
| View operational reports | ⛔ | own progress | ⛔ | ⛔ | ✅ | ✅ |
| View audit logs | ⛔ | ⛔ | ⛔ | ⛔ | ✅ (proposed) | ✅ |
| Configure roles/permissions | ⛔ | ⛔ | ⛔ | ⛔ | ⛔ | ✅ |
| Platform settings | ⛔ | ⛔ | ⛔ | ⛔ | ✅ (scope GAP-21) | ✅ |
| Admin MFA / approval policy | — | — | — | — | — | **TBD-10** |

## 5. Explicit Tutor vs Instructor Distinction (proposed — confirm per TBD-09)

| Dimension | TUTOR | INSTRUCTOR |
|---|---|---|
| Primary focus | Delivering live/mentored learning to assigned classes. | Owning and maintaining learning content. |
| Data scope | Classes they are assigned to (`class_tutors`). | Courses they own or are granted (`courses.owner_user_id`). |
| Learner visibility | Roster of assigned classes. | Course-level analytics only, as granted. |
| Content editing | No (unless separately granted). | Yes, for assigned/owned courses. |
| Assessments | Review submissions/feedback in assigned classes (Phase 2). | Authors quizzes/assignments (Phase 2). |

## 6. Enforcement Rules

1. Every protected backend operation declares required authentication + permissions (FR-AUTH-006, NFR-001).
2. Resource-level checks: ownership (own orders/progress), entitlement (lesson access), assignment (tutor), ownership/grant (instructor), permission (admin).
3. Users cannot assign privileged roles to themselves; role changes require `user.role.assign` permission and are audited (FR-AUDIT-001).
4. Effective permissions = union of permissions across all roles held by the user.
5. Admin roles use the Admin Panel; a user holding both LEARNER and TUTOR roles switches context in the User Panel without a second account (TechDoc §9.3).
