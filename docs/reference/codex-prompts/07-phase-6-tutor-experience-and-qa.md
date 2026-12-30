# Phase 6 — Tutor Experience, Scheduling & Quality Assurance

## Objective

Implement the tutor/instructor workflows that are confirmed in the product requirements, then run an end-to-end quality pass across the MVP.

## Precondition

Confirm the role distinction and permissions for Tutor versus Instructor. Confirm the scheduling model and live-session provider before building provider-specific integrations. Keep unresolved provider choices behind an abstraction.

## Tutor/instructor capabilities

Implement only approved capabilities, which may include:
1. Tutor/instructor dashboard.
2. View assigned Programs, Classes/Cohorts, and Courses.
3. View assigned learners and relevant enrollment information.
4. View and manage assigned session schedules, if permitted.
5. Access live-session links and session metadata.
6. Update session status or attendance only if defined.
7. View learner progress only within authorized assignments.
8. Manage learning content only where explicit permissions allow it.

## Scheduling and live sessions

- Use the approved time zone strategy.
- Store timestamps consistently and display them in the intended local time zone.
- Prevent unauthorized schedule changes.
- Avoid creating duplicate sessions on retries.
- Keep provider-specific meeting integration isolated.
- Do not invent attendance, cancellation, or rescheduling policies.

## End-to-end QA

Validate the complete primary journey:

1. Admin creates a Program, Class/Cohort, Course, and content.
2. Admin publishes an offering and opens registration.
3. Public user browses the catalog and views details.
4. User signs in with Google.
5. User completes checkout.
6. Backend verifies payment.
7. Enrollment and entitlement are created exactly once.
8. Learner sees the item in My Learning.
9. Learner accesses authorized lessons and records progress.
10. Tutor/instructor sees only the assigned information and actions they are permitted to access.

## Quality gates

Run:
- Unit tests
- Integration tests
- API authorization tests
- Payment/webhook idempotency tests
- End-to-end tests for critical user journeys
- Lint and type checks
- Production build
- Basic accessibility and responsive checks
- Dependency/security checks available in the repository

## Final review

Inspect:
- Authorization gaps
- Data leakage between users
- Invalid state transitions
- Duplicate payment processing
- Broken empty/error/loading states
- Incomplete audit logging
- Missing environment variables or deployment documentation
- Unresolved `TBD` decisions that block production

## Acceptance criteria

- Tutor/instructor access is restricted to assigned and authorized resources.
- Critical end-to-end learning and payment flows pass.
- No known critical authorization or payment-integrity defect remains.
- Known limitations and deferred features are documented.
- Deployment and operational instructions are updated.

## Completion report

Provide:
- Summary of delivered scope.
- End-to-end test evidence and exact commands.
- Known bugs and limitations.
- Deferred features.
- Remaining product decisions.
- Production readiness assessment with evidence.

Do not claim production readiness if critical `TBD` decisions, security gaps, or failing critical tests remain.
