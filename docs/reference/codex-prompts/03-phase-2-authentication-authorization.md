# Phase 2 — Authentication & Authorization

## Objective

Implement identity, Google sign-in, user profile foundations, and backend-enforced role-based access control.

## Precondition

Use the approved PRD, SRS, role-permission matrix, and technical architecture. If Google OAuth configuration or role policy is incomplete, identify the missing decision before implementation.

## Functional scope

1. Google OAuth / OIDC sign-in and sign-out.
2. Secure session or token lifecycle according to the approved architecture.
3. User identity and profile persistence.
4. User status handling, such as active or disabled, if defined in the requirements.
5. Support multiple roles for one user if the approved model requires it.
6. Roles initially include the relevant user-side roles:
   - Learner / Student
   - Tutor
   - Instructor
   - Admin
   - Super Admin
7. Backend authorization guards/policies.
8. Frontend role-aware navigation and route handling.
9. Admin user and role management APIs/UI only to the extent included in the approved phase scope.
10. Audit important administrative role changes.

## Critical rules

- Authentication answers “who is this user?”; authorization answers “what may this user do?”
- Successful Google login must not grant access to paid learning content.
- Never trust role claims submitted by the browser.
- Enforce authorization on every protected backend operation.
- Do not rely only on hidden frontend menus.
- Prevent privilege escalation and unauthorized role assignment.
- Do not allow ordinary users to assign themselves Admin, Super Admin, Tutor, or Instructor roles.
- Keep role assignment and learning entitlement as separate concerns.

## Security requirements

- Validate OAuth/OIDC state and callback flows.
- Follow secure cookie/session practices for the selected architecture.
- Protect against CSRF where applicable.
- Do not log tokens, secrets, or sensitive authentication payloads.
- Handle disabled users and expired sessions consistently.
- Add rate limiting to sensitive authentication endpoints where appropriate.

## Tests

Cover:
- Successful and failed Google authentication flows (mock external provider as needed).
- User creation and existing-user sign-in.
- Multiple roles, if supported.
- Allowed and denied API access.
- Disabled-user behavior.
- Attempts to self-assign privileged roles.
- Frontend route behavior, without treating it as the security boundary.

## Acceptance criteria

- A user can authenticate using the configured Google OAuth application.
- User identity is persisted safely.
- Backend endpoints enforce role permissions.
- User role does not imply paid-course access.
- Unauthorized role changes are rejected and audited.
- Tests cover critical authentication and authorization cases.

## Completion report

Report configuration steps, environment variables, role matrix implemented, security considerations, test results, and remaining gaps. Stop for review before Phase 3.
