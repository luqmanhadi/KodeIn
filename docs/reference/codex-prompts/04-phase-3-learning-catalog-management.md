# Phase 3 — Learning Catalog & Management

## Objective

Implement the core learning-domain management and public catalog: Programs, Classes/Cohorts, Courses, curriculum, and learning content metadata.

## Precondition

Use the approved domain model, ERD, business rules, and role-permission matrix. Do not proceed with unresolved domain relationships that would cause destructive schema changes.

## Admin capabilities

Implement the approved workflows to:
1. Create, view, update, archive, and publish Programs.
2. Create and manage Classes/Cohorts under the correct domain relationship.
3. Configure class details such as schedule, capacity, registration window, and learning period when confirmed by the requirements.
4. Create and manage reusable Courses.
5. Organize course content into sections/modules and lessons.
6. Associate Programs and Classes with their included Courses according to the approved model.
7. Manage tutor/instructor assignment only if the approved requirements define it for this phase.
8. Preview offerings before publication.

## Public catalog capabilities

1. List published offerings.
2. View offering details.
3. Filter and search using fields that are actually supported by the data model.
4. Show availability and registration status accurately.
5. Do not expose draft or unpublished offerings publicly.

## Domain and state rules

- Program, Class/Cohort, and Course remain separate entities.
- Publication status is separate from registration status.
- Registration availability must account for configured dates, capacity, and other approved constraints.
- Do not accept purchases in this phase unless Phase 4 is implemented.
- Do not grant access merely because a user can see a catalog item.
- Existing enrollments and entitlements must not be deleted merely because an offering is archived or unpublished.

## UI/UX

Provide:
- Admin list, detail, create, and edit views.
- Clear validation and confirmation for publish/archive actions.
- Public catalog and offering detail pages.
- Loading, empty, and error states.
- Responsive layouts.

## Tests

Cover:
- CRUD and validation.
- Publish/unpublish rules.
- Public visibility.
- Registration-window and capacity display logic, where defined.
- Role permissions.
- Relationships between Program, Class/Cohort, and Course.

## Acceptance criteria

- Admin can manage the approved catalog entities.
- Public users can browse published offerings without purchasing.
- Unpublished offerings are not publicly discoverable.
- Domain relationships and state rules are covered by tests.
- No enrollment or paid access is created by catalog browsing.

## Completion report

Report schema changes, APIs, UI routes, permissions, test results, and unresolved catalog decisions. Stop for review before Phase 4.
