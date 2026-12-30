# Phase 5 — Learner Experience

## Objective

Implement the learner-facing experience for discovering learning offerings and consuming purchased learning content.

## Precondition

Use approved catalog, authentication, entitlement, and content-access requirements. Do not assume a content-access duration if the product owner has not decided it.

## Scope

1. Public catalog and offering detail integration.
2. Authenticated learner dashboard.
3. My Learning page showing valid enrollments/learning access.
4. Course curriculum navigation.
5. Lesson detail/player experience.
6. Support for the approved content types, such as video, text, downloadable resources, or links.
7. Learning progress tracking.
8. Resume/continue-learning behavior if supported by the requirements.
9. Responsive and accessible UI states.

## Access-control requirements

- A signed-in user without the required entitlement must not access paid lesson content.
- Validate entitlement on the backend for every protected content request.
- Respect entitlement start/end dates and resource scope.
- Do not expose private video or file URLs publicly if the provider supports protected delivery.
- Do not rely on frontend route guards alone.
- Public catalog visibility does not imply content access.
- Do not grant access based solely on a role such as Learner.

## Progress requirements

- Define progress semantics based on the approved SRS.
- Avoid marking a lesson complete merely because a page was opened unless explicitly specified.
- Ensure progress belongs to the correct user and learning resource.
- Handle repeated access and progress updates idempotently.
- Keep progress data separate from payment and entitlement data.

## UI/UX

Include:
- Empty My Learning state.
- Continue-learning state.
- Locked-content state with a clear explanation.
- Loading and error states.
- Course outline and lesson navigation.
- Clear progress indicators.
- Video loading/error handling.

## Tests

Cover:
- Entitled learner access.
- Non-entitled user denial.
- Expired entitlement denial.
- Progress creation and updates.
- Cross-user data isolation.
- Lesson navigation and key UI states.

## Acceptance criteria

- Learners can find their purchased learning items.
- Learners can access only content covered by a valid entitlement.
- Progress is stored against the correct user and lesson/course.
- Unauthorized access is blocked server-side.
- Core learner workflows work on desktop and mobile.

## Completion report

Report implemented screens, APIs, access-control behavior, progress rules, tests, and unresolved content-provider/access-duration decisions. Stop for review before Phase 6.
