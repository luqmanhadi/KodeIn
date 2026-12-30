import { createHmac, timingSafeEqual, randomBytes } from "crypto";

/**
 * Pure domain logic — no framework/DB dependencies.
 * Business rules: docs/product/BUSINESS_RULES.md
 */

export type EffectiveRegistrationStatus = "NOT_OPEN" | "OPEN" | "CLOSED" | "FULL";

export interface RegistrationInputs {
  publicationStatus: string; // DRAFT | PUBLISHED | ARCHIVED
  registrationSetting: string; // AUTO | OPEN | CLOSED
  registrationStartAt: Date | null;
  registrationEndAt: Date | null;
  capacity: number | null;
  activeEnrollmentCount: number;
}

/**
 * D-17 working default: effective registration status is derived.
 * Admin CLOSED overrides everything; otherwise window + capacity decide.
 * (BR-009, BR-010, FR-ADM-004)
 */
export function effectiveRegistration(
  c: RegistrationInputs,
  now: Date = new Date(),
): EffectiveRegistrationStatus {
  if (c.registrationSetting === "CLOSED") return "CLOSED";
  if (c.registrationStartAt && now < c.registrationStartAt) return "NOT_OPEN";
  if (c.registrationEndAt && now > c.registrationEndAt) return "CLOSED";
  if (c.capacity !== null && c.activeEnrollmentCount >= c.capacity) return "FULL";
  return "OPEN";
}

export const CHECKOUT_BLOCKING_STATUSES: Record<EffectiveRegistrationStatus, string | null> = {
  OPEN: null,
  NOT_OPEN: "CLASS_REGISTRATION_NOT_OPEN",
  CLOSED: "CLASS_REGISTRATION_CLOSED",
  FULL: "CLASS_FULL",
};

export interface EntitlementLike {
  status: string; // ACTIVE | EXPIRED | REVOKED | SUSPENDED
  startsAt: Date;
  expiresAt: Date | null;
}

/** FR-LEARN-002 / FR-ENR-004: entitlement must be ACTIVE and within window. */
export function isEntitlementActive(e: EntitlementLike, now: Date = new Date()): boolean {
  if (e.status !== "ACTIVE") return false;
  if (e.startsAt > now) return false;
  if (e.expiresAt && e.expiresAt < now) return false;
  return true;
}

/** Expiry derived from class content access policy (TBD-01 working default). */
export function entitlementExpiry(
  policy: "PERPETUAL" | "CLASS_PERIOD",
  classEndsAt: Date | null,
): Date | null {
  if (policy === "CLASS_PERIOD") return classEndsAt;
  return null;
}

/** BR-014 / DR-05: order numbers are unique, opaque-enough, sortable. */
export function generateOrderNumber(now: Date = new Date()): string {
  const ymd = now.toISOString().slice(0, 10).replace(/-/g, "");
  const rand = randomBytes(4).toString("hex").toUpperCase();
  return `ORD-${ymd}-${rand}`;
}

export interface WebhookPayloadLike {
  eventId: string;
  paymentRef: string;
  amount: number;
  currency: string;
  status: string;
}

/** FR-PAY-002: HMAC-SHA256 over the raw body, timing-safe compare. */
export function signPayload(rawBody: string, secret: string): string {
  return createHmac("sha256", secret).update(rawBody).digest("hex");
}

export function verifyWebhookSignature(
  rawBody: string,
  signature: string | undefined,
  secret: string,
): boolean {
  if (!signature) return false;
  const expected = signPayload(rawBody, secret);
  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(signature, "utf8");
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

/** DR-11: amount on the webhook must match the payment attempt exactly. */
export function isAmountMatch(webhookAmount: number, paymentAmount: number): boolean {
  return Number.isInteger(webhookAmount) && webhookAmount === paymentAmount;
}

/** Role -> permission map (code-level source of truth; DB tables seeded for future dynamic config). */
export const ROLE_PERMISSIONS: Record<string, string[]> = {
  LEARNER: [],
  TUTOR: ["tutor.panel"],
  INSTRUCTOR: ["instructor.panel"],
  ADMIN: [
    "admin.panel",
    "program.manage",
    "class.manage",
    "class.publish",
    "course.manage",
    "lesson.manage",
    "user.manage",
    "role.assign",
    "order.read",
    "enrollment.manage",
    "report.view",
    "audit.read",
    "tutor.panel",
  ],
  SUPER_ADMIN: [
    "admin.panel",
    "program.manage",
    "class.manage",
    "class.publish",
    "course.manage",
    "lesson.manage",
    "user.manage",
    "role.assign",
    "order.read",
    "enrollment.manage",
    "report.view",
    "audit.read",
    "settings.manage",
    "tutor.panel",
  ],
};

export function effectivePermissions(roles: string[]): string[] {
  const set = new Set<string>();
  for (const r of roles) for (const p of ROLE_PERMISSIONS[r] ?? []) set.add(p);
  return [...set];
}
