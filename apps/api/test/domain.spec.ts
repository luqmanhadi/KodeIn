import { describe, expect, it } from "vitest";
import {
  CHECKOUT_BLOCKING_STATUSES,
  effectiveRegistration,
  entitlementExpiry,
  generateOrderNumber,
  isAmountMatch,
  isEntitlementActive,
  verifyWebhookSignature,
  signPayload,
  effectivePermissions,
} from "../src/common/lib/domain";

describe("effectiveRegistration (FR-ADM-004, BR-009, BR-010, D-17)", () => {
  const base = {
    publicationStatus: "PUBLISHED",
    registrationSetting: "AUTO",
    registrationStartAt: null,
    registrationEndAt: null,
    capacity: null,
    activeEnrollmentCount: 0,
  };

  it("OPEN when auto, no window, capacity not reached", () => {
    expect(effectiveRegistration(base)).toBe("OPEN");
  });

  it("NOT_OPEN before window start", () => {
    const future = new Date(Date.now() + 86400_000);
    expect(effectiveRegistration({ ...base, registrationStartAt: future })).toBe("NOT_OPEN");
  });

  it("CLOSED after window end", () => {
    const past = new Date(Date.now() - 86400_000);
    expect(effectiveRegistration({ ...base, registrationEndAt: past })).toBe("CLOSED");
  });

  it("FULL at capacity (BR-010)", () => {
    expect(effectiveRegistration({ ...base, capacity: 2, activeEnrollmentCount: 2 })).toBe("FULL");
  });

  it("not FULL when under capacity", () => {
    expect(effectiveRegistration({ ...base, capacity: 2, activeEnrollmentCount: 1 })).toBe("OPEN");
  });

  it("admin CLOSED overrides open window (BR-009)", () => {
    expect(effectiveRegistration({ ...base, registrationSetting: "CLOSED" })).toBe("CLOSED");
  });

  it("admin OPEN does not bypass past window (derived precedence)", () => {
    const past = new Date(Date.now() - 86400_000);
    expect(effectiveRegistration({ ...base, registrationSetting: "OPEN", registrationEndAt: past })).toBe("CLOSED");
  });

  it("maps blocking statuses to error codes", () => {
    expect(CHECKOUT_BLOCKING_STATUSES.OPEN).toBeNull();
    expect(CHECKOUT_BLOCKING_STATUSES.CLOSED).toBe("CLASS_REGISTRATION_CLOSED");
    expect(CHECKOUT_BLOCKING_STATUSES.FULL).toBe("CLASS_FULL");
  });
});

describe("entitlement validity (FR-LEARN-002, FR-ENR-004)", () => {
  const now = new Date("2026-06-15T10:00:00Z");

  it("active within window", () => {
    expect(
      isEntitlementActive(
        { status: "ACTIVE", startsAt: new Date("2026-06-01"), expiresAt: new Date("2026-07-01") },
        now,
      ),
    ).toBe(true);
  });

  it("expired entitlement denies access (AC-5-3)", () => {
    expect(
      isEntitlementActive(
        { status: "ACTIVE", startsAt: new Date("2026-01-01"), expiresAt: new Date("2026-06-14") },
        now,
      ),
    ).toBe(false);
  });

  it("revoked entitlement denies access", () => {
    expect(
      isEntitlementActive({ status: "REVOKED", startsAt: new Date("2026-01-01"), expiresAt: null }, now),
    ).toBe(false);
  });

  it("not yet started denies access", () => {
    expect(
      isEntitlementActive(
        { status: "ACTIVE", startsAt: new Date("2026-07-01"), expiresAt: null },
        now,
      ),
    ).toBe(false);
  });

  it("perpetual policy => no expiry; class-period policy => class endsAt (TBD-01 default)", () => {
    const endsAt = new Date("2026-12-31");
    expect(entitlementExpiry("PERPETUAL", endsAt)).toBeNull();
    expect(entitlementExpiry("CLASS_PERIOD", endsAt)).toEqual(endsAt);
  });
});

describe("webhook signature & amount (FR-PAY-002, DR-11)", () => {
  const secret = "s3cr3t";
  const body = JSON.stringify({ eventId: "evt_1", amount: 499000 });

  it("valid signature passes", () => {
    expect(verifyWebhookSignature(body, signPayload(body, secret), secret)).toBe(true);
  });

  it("tampered body fails", () => {
    const sig = signPayload(body, secret);
    const tampered = body.replace("499000", "1");
    expect(verifyWebhookSignature(tampered, sig, secret)).toBe(false);
  });

  it("wrong secret fails", () => {
    expect(verifyWebhookSignature(body, signPayload(body, "other"), secret)).toBe(false);
  });

  it("missing signature fails", () => {
    expect(verifyWebhookSignature(body, undefined, secret)).toBe(false);
  });

  it("amount must match exactly and be integer", () => {
    expect(isAmountMatch(499000, 499000)).toBe(true);
    expect(isAmountMatch(499001, 499000)).toBe(false);
    expect(isAmountMatch(10.5, 10)).toBe(false);
  });
});

describe("order number (BR-014)", () => {
  it("unique across calls", () => {
    const a = generateOrderNumber();
    const b = generateOrderNumber();
    expect(a).not.toBe(b);
    expect(a).toMatch(/^ORD-\d{8}-[0-9A-F]{8}$/);
  });
});

describe("RBAC (FR-AUTH-006, TBD-09)", () => {
  it("admin lacks settings.manage; super admin has it", () => {
    expect(effectivePermissions(["ADMIN"])).not.toContain("settings.manage");
    expect(effectivePermissions(["SUPER_ADMIN"])).toContain("settings.manage");
  });

  it("tutor+learner union includes both", () => {
    const perms = effectivePermissions(["TUTOR", "LEARNER"]);
    expect(perms).toContain("tutor.panel");
  });
});
