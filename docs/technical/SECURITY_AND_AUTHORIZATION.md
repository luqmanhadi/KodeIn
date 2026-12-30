# Security & Authorization

| Field | Value |
|---|---|
| Document | Security & Authorization (canonical) |
| Version | 1.0.0 |
| Source | Docx Part III §9 (Auth Design), §14 (Security/Privacy/Audit), Codex Guide §8; SRS NFR-001…005 |
| Status | Baseline. Admin MFA (TBD-10), session strategy (GAP-22), and account-deletion lifecycle are open. |

## 1. Authentication Design — Google OAuth 2.0 / OIDC

- Use Google OAuth 2.0 / OpenID Connect Authorization Code flow **with PKCE** where supported by the chosen client architecture.
- Validate ID token: **signature, issuer, audience, expiry, nonce, and verified email claim** where applicable.
- Use Google's **stable subject identifier (`sub`)** as the provider identity key; **never email** as the permanent external identity key (DR-14).
- Link external identity to exactly **one** internal `users` record (unique `provider` + `provider_subject`).
- Create an application session after successful identity validation.
- Never store the Google client secret in browser code or source control.
- Google authentication establishes **identity only** — it never grants paid learning access (FR-AUTH-004, BR-005).
- Whether any Google account may register or email/domain restrictions apply: **TBD-09/OD-09**.

## 2. Authorization — RBAC

- Roles are bundles of permissions; permissions enforced in **backend guards/policies** with data scoping by ownership/assignment.
- Roles: LEARNER, TUTOR, INSTRUCTOR, ADMIN, SUPER_ADMIN — matrix in [USER_ROLES_AND_PERMISSIONS.md](../product/USER_ROLES_AND_PERMISSIONS.md).
- Example permissions: `program.read`, `program.create`, `program.publish`, `class.manage`, `user.role.assign`, `order.read`, `enrollment.grant`, `enrollment.revoke`, `content.manage`, `report.view`.
- **Route visibility is not a security boundary** — every protected API operation must be authorized server-side (NFR-001).
- Never trust role or permission claims sent by the browser.
- Users cannot self-assign privileged roles; role changes require permission and are audited.

### Resource-level authorization

| Access type | Check |
|---|---|
| Own orders / progress / profile | Ownership: `user_id` match. |
| Lesson / resource access | Active entitlement (`access_entitlements`) with status + time window (BR-011, FR-ENR-004, FR-LEARN-002). |
| Tutor operations | Assignment via `class_tutors` (BR-012). |
| Instructor content | `courses.owner_user_id` or explicit grant. |
| Admin operations | Explicit permission + panel context. |
| Super Admin operations | SUPER_ADMIN-only permissions. |

## 3. Payment Webhook Security

- Process webhooks only through a server endpoint (FR-PAY-001).
- Verify authenticity using the provider's supported mechanism (signature/secret) (FR-PAY-002).
- Protect against **forgery and replay**: verify signatures, persist provider event IDs, enforce uniqueness, handle duplicate and out-of-order events (FR-PAY-003).
- Acknowledge only after safely recording the event; fulfillment may be asynchronous.
- **Never trust a frontend redirect/success page as proof of payment** (BR-006).
- **Never trust client-supplied amount, price, user ID, or payment status** (DR-11).

## 4. Media & File Security

- Private buckets for paid content; short-lived signed URLs or provider playback tokens **only after entitlement checks**.
- Never expose private storage keys or permanent signed URLs.
- Validate file type, size, and upload authorization; malware-scanning requirements TBD.
- Do not serve large video files through application processes (NFR-008).

## 5. Application Security Controls

| Control | Requirement |
|---|---|
| Session handling | Secure, HttpOnly, SameSite cookies **where cookie-based auth is selected** (final choice GAP-22). |
| CSRF | Protect where applicable. |
| CORS | Enforce allowlist. |
| Rate limiting | Authentication, checkout, and sensitive endpoints. |
| Input validation | All user input validated and sanitized on backend; protect against XSS and injection. |
| File upload | Type/size/authorization validation. |
| Transport | Encrypt traffic in transit; managed encryption at rest where available. |
| Secrets | Environment/secret management only; `.env.example` with placeholders; never committed. |
| Logging hygiene | Never log access tokens, OAuth secrets, payment credentials, or unnecessary personal data. |

## 6. Privacy

- Collect only necessary personal data (NFR-005).
- Privacy notice, data retention, user deletion/anonymization, and incident response procedures must be defined **before production** (GAP-23).
- Account deletion/anonymization lifecycle: TBD (SRS §5.1).

## 7. Audit Logging

Audit events required (FR-AUDIT-001):

- Sensitive admin actions.
- Payment status changes.
- Role changes (assignment/revocation).
- Manual enrollment/entitlement grants and revocations.
- Publication changes (per TechDoc §14).

Audit record: actor, action, entity type/id, before/after data, IP address, timestamp (`audit_logs`).

## 8. Known Open Security Decisions

| ID | Decision | Status |
|---|---|---|
| TBD-10 | Admin MFA and approval policy for sensitive actions | Open |
| GAP-22 | Session strategy: cookie session vs token | Open (technical — decide with ADR in Phase 2) |
| OD-09 | Google account restrictions (any account vs domain allowlist) | Open |
| GAP-23 | Privacy/retention/deletion policy | Required before production |
| GAP-20 | First Super Admin bootstrap procedure | Open (operational — define in Phase 2) |
