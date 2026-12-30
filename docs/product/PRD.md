# PRD — Product Requirements Document

| Field | Value |
|---|---|
| Document | Product Requirements Document (PRD) |
| Product | Digital Learning & Mentoring Platform |
| Version | 1.0.0 (canonical extraction) |
| Source | `docs/reference/Learning_Platform_Product_Documentation_v1.0.docx`, Part I |
| Status | Baseline — pending product-owner approval of open decisions |
| Terminology source | See [Glossary](../README.md#glossary) |

> **Status legend used across all canonical docs**
> - **CONFIRMED** — stated as a requirement in the source document.
> - **PROPOSED** — a recommendation in the source document, not yet confirmed.
> - **TBD** — explicitly unresolved; must not be silently assumed by implementation.

---

## 1. Product Overview

The platform is a web-based digital learning and mentoring platform that combines self-paced
courses, structured learning programs, and tutor-led sessions. It enables users to discover
programs, purchase access, consume learning materials, attend mentoring sessions, complete
assignments, and track progress.

**Scope note (CONFIRMED, source: "Important Scope Note"):**

- The first release is a **paid-access learning platform**.
- Users authenticate using **Google**.
- A user may browse published programs without purchasing.
- Paid learning access is granted automatically **only after the backend verifies successful payment**.
- Admins create and publish programs/classes and configure price, schedule, capacity, tutors, and learning content.
- The initial product has **two application panels**: User Panel and Admin Panel.
  Student, Tutor, and Instructor experiences share the User Panel with role- and
  permission-based navigation. Admin functions are restricted to the Admin Panel.

## 2. Product Vision

One platform, multiple ways to learn: enable learners to build practical skills through
structured digital content and human mentoring in one consistent learning experience.

## 3. Product Positioning

| Reference | Product pattern adopted |
|---|---|
| MySkill | Structured programs, learning paths, mentoring, and career-oriented learning |
| Udemy | Course catalog, course detail, video-based learning, and self-paced learning |
| KODEIN | Project-based learning, tutor guidance, and visible learning outcomes |

These are pattern references only. The platform must not copy proprietary designs or assume
unspecified features.

## 4. Product Goals

| ID | Goal |
|---|---|
| G-01 | Allow users to discover and purchase learning programs online. |
| G-02 | Provide a unified learning experience for video, documents, assignments, quizzes, and live tutor sessions. |
| G-03 | Allow admins to configure and operate programs/classes without developer intervention. |
| G-04 | Grant and revoke learning access based on verified purchase and entitlement rules. |
| G-05 | Track learner participation and progress at program, course, and lesson level. |
| G-06 | Create a foundation that can later support subscriptions, bundles, external instructors, and corporate learning. |

## 5. Non-Goals for Initial Release

- Native iOS and Android applications.
- Fully open instructor marketplace with self-service onboarding and automated payouts.
- Custom-built video conferencing infrastructure.
- AI tutor or AI-generated learning paths.
- Advanced affiliate/referral marketplace.
- Complex gamification and social feed.
- Multi-tenant corporate LMS.

## 6. Target Users & Personas

| Persona | Goals | Primary capabilities |
|---|---|---|
| Guest | Explore available learning programs before registering. | View homepage, catalog, program detail, tutor profile, price, schedule, and registration. |
| Learner / Student | Purchase and complete learning programs. | Google login, checkout, access purchased content, attend sessions, submit assignments, view progress. |
| Tutor | Deliver mentoring and assess learners. | View assigned classes, schedule, roster, attendance, review submissions, provide feedback. |
| Instructor / Content Owner | Create or maintain learning content where permitted. | Manage assigned courses, sections, lessons, quizzes, and assignments. |
| Admin | Operate the learning business and control platform access. | Manage users, roles, programs, classes, tutors, content, orders, payment status, and reporting. |

A single user account **may hold multiple roles** (e.g., a Tutor may also purchase a program as
a Learner). The system must not create separate identity records per role.
See [USER_ROLES_AND_PERMISSIONS.md](USER_ROLES_AND_PERMISSIONS.md).

## 7. Terminology

Canonical terms (see also Glossary in docs README): **Program, Class/Cohort, Course, Learning
Path (post-MVP), Section, Lesson, Live Session, Enrollment, Entitlement, Order, Payment.**

These entities must remain conceptually and physically separate. Do not merge them to simplify
implementation. Definitions:

| Term | Definition |
|---|---|
| Course | Reusable learning content containing sections and lessons. |
| Program | A sellable learning offering that packages one or more courses and/or mentoring components. |
| Class / Cohort | A specific delivery instance or batch of a program, with enrollment window, schedule, tutor assignment, and capacity. |
| Learning Path | An ordered/recommended sequence of courses/programs. **Post-MVP unless required.** |
| Section | A logical grouping of lessons within a course. |
| Lesson | A learning unit such as video, article, document, quiz, or assignment. |
| Live Session | A scheduled tutor-led learning event associated with a class. |
| Enrollment | A learner's participation record in a class or program. |
| Entitlement | A permission record describing what learning resource a user may access and for what period. |
| Order | A user's purchase intent and commercial record. |
| Payment | A payment attempt or confirmed payment event from a payment provider. |

## 8. Core Business Model

Initial monetization is **paid access per program/class**. The platform may later support free
programs, subscriptions, bundles, and other pricing models, but these are not assumed to be in
the MVP.

### 8.1 Purchase Model

| ID | Rule |
|---|---|
| BM-01 | A program/class may be configured as free or paid; paid is the primary initial model. *(Free-enrollment flow is not yet specified — see Audit GAP-08.)* |
| BM-02 | Admin configures price, registration opening/closing time, quota/capacity, and publication status. |
| BM-03 | A user may view public program information without purchasing. |
| BM-04 | A user must authenticate before checkout. |
| BM-05 | The user purchases a specific program/class offering, not a generic global account entitlement. **Purchase unit ambiguity: see TBD-07.** |
| BM-06 | Successful verified payment creates the corresponding enrollment and entitlement automatically. |

### 8.2 Access Duration — TBD-01

Whether learning material access remains available permanently after a cohort ends or expires
with the class period is **TBD**. PROPOSED product policy: separate class participation dates
from content access expiry, so a learner's live mentoring period can end while access to
recordings/materials persists for a separately defined period.

### 8.3 Revenue and Commission — TBD-05 / OD-05

Instructor revenue share, platform commission, tax treatment, payment gateway fees, settlement,
and payout are **TBD** and excluded from MVP unless explicitly approved. The initial platform
may operate with platform-owned programs and admin-managed tutor compensation.

## 9. Product Modules & MVP Flags

| Module | User Panel | Admin Panel | MVP |
|---|---|---|---|
| Authentication & Profile | Google sign-in, profile, account settings | User lookup, account status, role assignment | Yes |
| Catalog & Program Detail | Browse, search/filter, view detail | Create/edit/publish programs and classes | Yes |
| Course & Content | View authorized lessons and resources | Manage courses, sections, lessons, resources | Yes |
| Checkout & Payment | Checkout, payment status, order history | View orders and payment status | Yes |
| Enrollment & Entitlement | My Learning and access status | Enrollment lookup and controlled access adjustment | Yes |
| Learning Experience | Video, document, lesson completion, progress | Content management and progress monitoring | Yes |
| Tutor & Live Session | View assigned sessions and join links | Assign tutors and schedule sessions | **Phase 1.1 / limited MVP** — exact boundary is TBD (Audit GAP-16) |
| Assignment & Quiz | Submit tasks and complete quizzes | Create assessment and review submissions | Phase 2 |
| Certificate | View/download certificate if eligible | Configure and issue certificates | Phase 2 |
| Reporting | Personal learning progress | Sales, enrollment, learning operations | Basic MVP |
| Subscription & Bundles | Manage recurring access | Manage plans and bundles | Later |

## 10. User Journeys

### 10.1 Guest → Paid Learner (primary commercial journey)

1. Guest opens the public website and browses published programs.
2. Guest opens program detail and reviews learning outcomes, curriculum, tutor, schedule, price, quota, and terms.
3. Guest selects Enroll/Buy and is prompted to sign in with Google if not authenticated.
4. Authenticated user reviews order summary and proceeds to payment.
5. Backend creates an order and payment transaction.
6. Payment provider processes the payment and sends a server-to-server notification/webhook.
7. Backend verifies the payment event, updates order/payment status, and creates enrollment and entitlement **idempotently**.
8. User receives confirmation and sees the purchased program in My Learning.
9. User opens learning content and attends scheduled sessions according to entitlement and class rules.

### 10.2 Admin Creates and Opens a Class

1. Admin creates or selects a program.
2. Admin creates a class/batch for that program.
3. Admin configures class name, description, delivery mode, enrollment window, start/end date, capacity, price, and access policy.
4. Admin associates courses and learning content with the class/program.
5. Admin assigns tutor(s) and configures live session schedules where applicable.
6. Admin saves as Draft, previews the public detail page, and publishes.
7. Published and open-for-registration classes appear in the public catalog.
8. Admin may close registration or mark the class full **without deleting existing learner access**.

### 10.3 Tutor Workflow

1. Tutor signs in using the same Google authentication mechanism.
2. System checks tutor role and assigned classes.
3. Tutor views assigned class roster and schedule.
4. Tutor opens the authorized live session link, records attendance where enabled, and reviews learner submissions.
5. Tutor provides feedback and assessment results **within assigned classes only**.

## 11. Admin Class Configuration

| Configuration | Description / validation |
|---|---|
| Program association | Select an existing program or create a new program. |
| Class name | Required, user-facing name for the batch. |
| Description | Required summary and learning outcomes. |
| Delivery mode | Self-paced, live mentoring, hybrid, or cohort-based. **Exact combinations TBD (see TBD-DeliveryMode).** |
| Course/content mapping | Attach one or more courses and define availability. |
| Tutor assignment | Assign one or more active tutor users. |
| Schedule | Timezone-aware date/time, duration, session link/location. |
| Price | Currency and amount; free/paid configuration. **Ownership (program vs class) TBD-07.** |
| Capacity | Optional maximum number of enrollments; prevent overselling. |
| Registration window | Start and end timestamps; enforce during checkout. |
| Learning period | Program/class start and end dates. |
| Content access policy | Access start/end rules; **TBD-01 pending business decision**. |
| Publication status | Draft, Published, Archived. |
| Registration status | Not Open, Open, Closed, Full. |

## 12. Success Metrics

| Metric | Definition |
|---|---|
| Program page conversion | Paid orders / unique program detail visitors. |
| Checkout conversion | Successful paid orders / initiated checkouts. |
| Payment success rate | Successful payment attempts / total payment attempts. |
| Enrollment success rate | Valid paid orders with active enrollment / valid paid orders. |
| Learning activation | Enrolled learners who start at least one lesson / total enrolled learners. |
| Course completion rate | Learners meeting completion rules / learners enrolled. |
| Live session attendance | Attended learner-session records / expected learner-session records. |
| Refund rate | Refunded orders / paid orders. |

Metric targets are TBD and should be set after baseline usage data exists.

## 13. MVP Scope & Release Strategy

| Release | Scope |
|---|---|
| MVP / Phase 1 | Google login, user/admin panels, RBAC, catalog, program/class setup, course/content management, paid checkout, payment verification, enrollment, entitlement, My Learning, lesson progress, basic order/admin reporting. |
| Phase 1.1 | Tutor assignment, live session scheduling and join links, attendance, notifications, operational improvements. |
| Phase 2 | Assignments, quizzes, grading, certificates, learning analytics, richer tutor tools. |
| Phase 3 | Subscriptions, bundles, external instructor marketplace, commission/payout, affiliate, corporate learning, advanced recommendations. |

Details: [MVP_SCOPE_AND_ROADMAP.md](../delivery/MVP_SCOPE_AND_ROADMAP.md).

## 14. Traceability

- Functional requirements: [SRS.md](SRS.md)
- Business rules: [BUSINESS_RULES.md](BUSINESS_RULES.md)
- Open decisions: [OPEN_DECISIONS.md](../decisions/OPEN_DECISIONS.md)
- Traceability matrix: [REQUIREMENTS_TRACEABILITY.md](REQUIREMENTS_TRACEABILITY.md)
