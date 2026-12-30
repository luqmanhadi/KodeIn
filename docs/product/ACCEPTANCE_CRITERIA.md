# Acceptance Criteria

| Field | Value |
|---|---|
| Document | Acceptance Criteria (canonical) |
| Version | 1.0.0 |
| Source | Docx Part II §7 (Critical Flows), Appendix C (MVP Acceptance Gate) |
| Status | Baseline — pending product-owner approval of open decisions |

Acceptance criteria are grouped by flow. Each criterion is traceable to requirements
([SRS.md](SRS.md)) via the [traceability matrix](REQUIREMENTS_TRACEABILITY.md).

## AC-1 Google Authentication (source: SRS §7.1)

| ID | Criterion | Requirements |
|---|---|---|
| AC-AUTH-1 | **Given** a visitor selects Continue with Google, **when** Google authentication succeeds, **then** the system creates or retrieves the internal user identity. | FR-AUTH-001, FR-AUTH-002 |
| AC-AUTH-2 | The same verified Google subject (`sub`) must map to the same internal user identity. | FR-AUTH-002 |
| AC-AUTH-3 | A successful login must **not** automatically create a paid enrollment or entitlement. | FR-AUTH-004 |
| AC-AUTH-4 | Suspended users must be denied protected application access according to account policy. | FR-AUTH-003 |

## AC-2 Paid Enrollment (source: SRS §7.2)

| ID | Criterion | Requirements |
|---|---|---|
| AC-PAY-1 | **Given** an authenticated user checks out an open class, **when** the order is created, **then** the order contains a price snapshot and a payment attempt. | FR-ORDER-002, FR-ORDER-003, FR-ORDER-004, BR-014 |
| AC-PAY-2 | **Given** a payment provider sends a valid success webhook, **when** the backend verifies it, **then** the order becomes Paid and enrollment/entitlement are created. | FR-PAY-001…004, FR-ENR-001, FR-ENR-002 |
| AC-PAY-3 | **When** the same webhook is delivered more than once, the system must **not** create duplicate enrollment or entitlement. | FR-PAY-003, FR-ENR-003, BR-007, BR-008 |
| AC-PAY-4 | **Given** payment is pending, failed, expired, or invalid, the user must not access paid content. | FR-PAY-005, FR-ENR-004 |
| AC-PAY-5 | **Given** an order is paid, the purchased class must appear in My Learning. | FR-LEARN-001 |

## AC-3 Class Publication (source: SRS §7.3)

| ID | Criterion | Requirements |
|---|---|---|
| AC-CAT-1 | Admin cannot publish a class missing mandatory fields. | FR-ADM-003 |
| AC-CAT-2 | Published classes appear in the catalog only when their visibility rules allow it. | FR-CAT-001, BR-001 |
| AC-CAT-3 | Closed or full classes cannot be purchased. | FR-ORDER-003, BR-009, BR-010 |
| AC-CAT-4 | Closing registration does not remove access from existing paid learners. | BR-009, BR-016 |

## AC-4 MVP Acceptance Gate (source: Appendix C — the release gate)

| # | Gate criterion | Related |
|---|---|---|
| 1 | A guest can browse published programs and view program/class detail. | FR-CAT-001/002, UC-01/02 |
| 2 | A guest can sign in with Google and receives one internal account identity. | FR-AUTH-001/002, UC-03 |
| 3 | An authenticated user can purchase an open class through the configured payment provider sandbox. | UC-04 |
| 4 | A payment success redirect alone does not grant access. | BR-006 |
| 5 | A verified payment webhook marks the order paid and creates enrollment/entitlement exactly once. | UC-05 |
| 6 | A learner can access only content included in their active entitlement. | FR-ENR-004, UC-06 |
| 7 | An admin can create, configure, publish, and close registration for a class. | UC-07/08/11 |
| 8 | An admin can assign a tutor to a class. | UC-09 |
| 9 | A tutor can see only assigned classes and relevant learners. | FR-TUTOR-002, UC-10 |
| 10 | A closed/full class cannot accept a new purchase. | BR-009/010 |
| 11 | Critical actions and payment events are auditable. | FR-AUDIT-001 |
| 12 | Automated tests cover authentication, authorization, payment webhook, enrollment, and content access. | NFR-009 |

## AC-5 Security/Authorization Test Expectations (derived from TechDoc §17 + master prompt §11)

The following must be verifiable by automated tests:

1. Unauthorized (unauthenticated) user cannot access private learning content.
2. User without entitlement cannot access paid lessons (FR-COURSE-003, BR-011).
3. Expired/revoked entitlement cannot grant access (FR-LEARN-002).
4. Duplicate payment webhook does not create duplicate enrollment (AC-PAY-3).
5. Learner cannot access another learner's private information (resource-level authorization).
6. Admin cannot perform Super Admin-only actions (RBAC enforcement).
7. Full or closed classes cannot accept new purchases (AC-CAT-3).
8. Webhook forgery/replay is rejected (FR-PAY-002, FR-PAY-003).
9. User cannot self-assign privileged roles (Phase 2).

> Note: criteria dependent on open decisions (e.g., exact expiry behavior under TBD-01, refund
> handling under TBD-05, seat reservation under TBD-06) must be finalized before their tests
> can be written; they are flagged in [OPEN_DECISIONS.md](../decisions/OPEN_DECISIONS.md).
