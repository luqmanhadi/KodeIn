# Business Rules

| Field | Value |
|---|---|
| Document | Business Rules (canonical) |
| Version | 1.0.0 |
| Source | `docs/reference/Learning_Platform_Product_Documentation_v1.0.docx`, SRS §4 + PRD §4 + TechDoc §8/§10 |
| Status | Baseline — pending product-owner approval of open decisions |

> All rules below are **CONFIRMED** requirements from the source document unless marked otherwise.
> Rules that depend on an open decision are annotated with the decision ID
> ([OPEN_DECISIONS.md](../decisions/OPEN_DECISIONS.md)).

## Catalog & Visibility

| ID | Rule | Source |
|---|---|---|
| BR-001 | Only Published programs/classes may appear in the public catalog. | SRS §4 |
| BR-002 | Publication status and registration status are separate state dimensions. | SRS §4 |
| BR-003 | A user may browse public program details without purchasing. | SRS §4 |

## Authentication & Checkout

| ID | Rule | Source |
|---|---|---|
| BR-004 | Authentication is required before checkout. | SRS §4 |
| BR-005 | A paid entitlement is granted only after verified successful payment. | SRS §4 |
| BR-006 | Frontend redirect/success page is not proof of payment. | SRS §4 |

## Payments & Idempotency

| ID | Rule | Source |
|---|---|---|
| BR-007 | Payment webhook processing must be idempotent. | SRS §4 |
| BR-008 | One successful order item must not create duplicate active enrollment for the same user and class. | SRS §4 |
| BR-014 | Order item price, currency, discount, and tax values must be snapshotted at purchase time. | SRS §4 |
| BR-015 | Refund behavior and resulting entitlement revocation/suspension must follow an approved refund policy; **policy is TBD-05**. | SRS §4 |

## Registration & Capacity

| ID | Rule | Source |
|---|---|---|
| BR-009 | A class closed to registration must not accept new checkout, but existing valid learners retain access under their entitlement policy. | SRS §4 |
| BR-010 | Class capacity must not be exceeded. Capacity reservation behavior during pending payment is **TBD-06**. | SRS §4 |

## Access Control

| ID | Rule | Source |
|---|---|---|
| BR-011 | Course content access is checked server-side, not only hidden in the UI. | SRS §4 |
| BR-012 | Tutor access is limited to assigned classes and associated learning data. | SRS §4 |
| BR-013 | Manual admin access grants/revocations require permission and audit log. | SRS §4 |
| BR-016 | Class end date does not automatically imply content entitlement expiry unless configured by access policy. *(Depends on TBD-01.)* | SRS §4 |

## Supporting Design Rules (TechDoc §8/§10 — engineering-level, CONFIRMED as design constraints)

| ID | Rule | Source |
|---|---|---|
| DR-01 | Separate Program from Class: Program is the reusable offering; Class is a specific batch/instance with schedule, tutor, capacity, and enrollment window. | TechDoc §8 |
| DR-02 | Separate Course from Program: courses are reusable content; a program can bundle one or more courses. | TechDoc §8 |
| DR-03 | Separate Order/Payment from Enrollment: a financial transaction is not itself a learning access record. | TechDoc §8 |
| DR-04 | Access is scoped via entitlements: user + resource + period + status. | TechDoc §8 |
| DR-05 | Snapshot commercial values in order items so later price changes do not rewrite historical purchases. | TechDoc §8 |
| DR-06 | Use UTC for stored timestamps; retain IANA timezone identifiers for class display and scheduling. | TechDoc §8 |
| DR-07 | Use soft deletion/archive for commercially or academically referenced entities; never hard-delete records that are part of order/enrollment history. | TechDoc §8 |
| DR-08 | Define unique constraints and idempotency keys for webhook processing, enrollment creation, and payment provider event handling. | TechDoc §8 |
| DR-09 | Persist provider event ID or deterministic idempotency key and enforce uniqueness at database level. | TechDoc §10.2 |
| DR-10 | Enrollment and entitlement creation must be safe to retry; use transactional outbox or equivalent reliable dispatch for payment-confirmed fulfillment. | TechDoc §10.2 |
| DR-11 | Never trust client-supplied amount, price, user ID, or payment status. | TechDoc §10.2 |
| DR-12 | Use decimal/integer minor units for monetary values; never floating-point. Store currency code explicitly (e.g., IDR). | Codex Guide §7 |
| DR-13 | Do not store raw payment card data. Do not store binary video files in PostgreSQL. | Codex Guide §7 |
| DR-14 | Google identity uses the stable subject identifier (`sub`); email is not the permanent external identity key. | TechDoc §9.1 |

## Rules Blocked by Open Decisions

These behaviors cannot be finalized until the corresponding decision is confirmed:

| Depends on | Affected rules/areas |
|---|---|
| TBD-01 (access duration) | BR-016, entitlement start/expiry, entitlement `Scheduled`/`Active` transitions (GAP-07) |
| TBD-05 (refund policy) | BR-015, refund state machine, revocation behavior |
| TBD-06 (seat reservation) | BR-010 enforcement strategy, checkout concurrency |
| TBD-07 (price ownership) | BR-014 snapshot source, purchase unit (GAP-11) |
| TBD-08 (repeat purchase) | BR-008 uniqueness scoping (per class vs per program) |
| TBD-DeliveryMode | Checkout validation and catalog display per delivery mode (GAP-17) |
