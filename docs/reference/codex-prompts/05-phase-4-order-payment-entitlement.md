# Phase 4 — Order, Payment, Enrollment & Entitlement

## Objective

Implement the commercial checkout flow and the trusted mechanism that grants learning access after successful payment.

## Precondition

Before implementation, confirm or explicitly isolate:
- Payment gateway/provider.
- Currency and tax/fee treatment, if applicable.
- Pending-payment expiry.
- Seat reservation behavior while payment is pending.
- Refund/cancellation behavior.
- Repeat-purchase rules.
- Whether price is configured at Program or Class level.

If these are unresolved, do not invent business policy. Propose an abstraction and list the decisions that block production activation.

## Core flow

1. Public user browses a published offering.
2. User signs in before checkout.
3. Backend validates that the offering is published and registration is open.
4. Backend validates capacity and price using trusted database values.
5. Backend creates an order and order item with a price snapshot.
6. Backend initiates a payment through the configured provider.
7. User completes payment on the provider's supported flow.
8. Backend verifies the payment result using a trusted provider callback/webhook or server-side verification.
9. Backend updates payment and order state transactionally.
10. Backend creates the appropriate enrollment.
11. Backend grants the appropriate entitlement.
12. User can see the purchased learning item in My Learning.

## Critical rules

- Never trust a frontend redirect or client-submitted “paid” status.
- Verify webhook signatures and provider-specific authenticity requirements.
- Make webhook processing idempotent.
- Prevent duplicate orders, enrollments, and entitlements caused by retries.
- Use database transactions for related state changes.
- Preserve an immutable or auditable payment event record.
- Snapshot purchased price and relevant terms.
- Validate amount, currency, provider reference, and order association.
- Prevent users from purchasing unpublished, closed, or full offerings.
- Keep Order, Payment, Enrollment, and Entitlement separate.
- Access checks must be enforced by backend APIs.
- Do not grant paid access for failed, cancelled, expired, or unverified payments.

## Failure and edge cases

Handle:
- Duplicate webhook delivery.
- Out-of-order provider events.
- Payment pending for too long.
- Payment failure or cancellation.
- Amount mismatch.
- Invalid signature.
- Provider timeout.
- User closes browser after paying.
- Retry and reconciliation.
- Capacity race conditions from concurrent checkouts.
- Refund/reversal events, according to the confirmed policy.

## Tests

Use provider mocks/sandbox where possible. Cover all critical success, failure, retry, duplicate, and concurrency paths.

## Acceptance criteria

- A valid successful payment grants the correct enrollment and entitlement.
- An unverified payment never grants access.
- Duplicate callbacks do not duplicate business records.
- Amount and order association are verified.
- Backend protects paid content using entitlement checks.
- Every important state transition is auditable.

## Completion report

Report provider integration, webhook security, state machine, transaction/idempotency strategy, test results, and all remaining production blockers. Stop for review before Phase 5.
