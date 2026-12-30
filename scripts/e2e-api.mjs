/**
 * E2E API test — requires API running on :3002 with seeded DB.
 * Covers the critical business rules (docs/product/ACCEPTANCE_CRITERIA.md):
 * auth gating, checkout eligibility, webhook verification/idempotency,
 * entitlement-based access, tutor scoping, admin controls.
 * Run: node scripts/e2e-api.mjs
 */
const BASE = process.env.API_BASE ?? "http://localhost:3002";
const SECRET = "mock-webhook-secret-dev";
import { createHmac } from "crypto";
import { PrismaClient } from "../apps/api/node_modules/@prisma/client/default.js";

const prisma = new PrismaClient();

let passed = 0, failed = 0;
const fails = [];
function check(name, cond, extra = "") {
  if (cond) { passed++; console.log(`  ok  ${name}`); }
  else { failed++; fails.push(name); console.log(`FAIL  ${name} ${extra}`); }
}

async function call(path, { method = "GET", body, cookie } = {}) {
  const res = await fetch(BASE + path, {
    method,
    headers: { "content-type": "application/json", ...(cookie ? { cookie } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  let json = null;
  try { json = await res.json(); } catch {}
  const setCookie = res.headers.get("set-cookie");
  return { status: res.status, json, setCookie };
}

function signedWebhook(payload) {
  const raw = JSON.stringify(payload);
  const sig = createHmac("sha256", SECRET).update(raw).digest("hex");
  return fetch(BASE + "/api/v1/webhooks/payments/mock", {
    method: "POST",
    headers: { "content-type": "application/json", "x-mock-signature": sig },
    body: raw,
  }).then(async (r) => ({ status: r.status, json: await r.json().catch(() => null) }));
}

async function login(email) {
  const r = await call("/api/v1/auth/dev-login", { method: "POST", body: { email } });
  const cookie = r.setCookie?.split(";")[0];
  return cookie;
}

const main = async () => {
  const learner = await prisma.user.findUnique({ where: { email: "learner@kodein.test" } });
  const demoClass = await prisma.class.findUnique({ where: { slug: "fullstack-web-batch-1" } });
  if (learner && demoClass) {
    const enrollments = await prisma.enrollment.findMany({ where: { userId: learner.id, classId: demoClass.id }, select: { id: true } });
    await prisma.lessonProgress.deleteMany({ where: { userId: learner.id, enrollmentId: { in: enrollments.map((e) => e.id) } } });
    await prisma.entitlement.deleteMany({ where: { userId: learner.id, classId: demoClass.id } });
    await prisma.enrollment.deleteMany({ where: { userId: learner.id, classId: demoClass.id } });
    const oldOrders = await prisma.order.findMany({ where: { userId: learner.id, items: { some: { classId: demoClass.id } } }, select: { id: true } });
    await prisma.webhookEvent.deleteMany({ where: { provider: "mock", payload: { path: ["paymentRef"], not: null } } }).catch(() => {});
    await prisma.payment.deleteMany({ where: { orderId: { in: oldOrders.map((o) => o.id) } } });
    await prisma.orderItem.deleteMany({ where: { orderId: { in: oldOrders.map((o) => o.id) } } });
    await prisma.order.deleteMany({ where: { id: { in: oldOrders.map((o) => o.id) } } });
  }
  console.log(`E2E against ${BASE}\n`);

  // ---- AC-AUTH: identity & gating ----
  const anon = await call("/api/v1/auth/me");
  check("anon /me -> null user", anon.status === 200 && anon.json === null);

  const learnerCookie = await login("learner@kodein.test");
  check("learner dev-login sets cookie", !!learnerCookie);
  const me = await call("/api/v1/auth/me", { cookie: learnerCookie });
  check("learner /me has LEARNER role", me.json?.roles?.includes("LEARNER"), JSON.stringify(me.json));

  const badLogin = await call("/api/v1/auth/dev-login", { method: "POST", body: { email: "nosuch@x.test" } });
  check("unknown user rejected", badLogin.status === 401);

  // ---- catalog public ----
  const classes = await call("/api/v1/catalog/classes");
  const list = classes.json?.programs?.flatMap((p) => p.classes) ?? [];
  const openClass = list.find((c) => c.slug === "fullstack-web-batch-1");
  const closedClass = list.find((c) => c.slug === "fullstack-web-batch-0");
  check("open class visible & OPEN", openClass?.registrationStatus === "OPEN");
  check("closed class visible & CLOSED", closedClass?.registrationStatus === "CLOSED");

  const detail = await call("/api/v1/catalog/classes/fullstack-web-batch-1");
  check("class detail shows curriculum", detail.json?.curriculum?.length > 0);
  const allLessons = detail.json.curriculum.flatMap((c) => c.sections.flatMap((s) => s.lessons));
  const previewLesson = allLessons.find((l) => l.isPreview);
  const privateLesson = allLessons.find((l) => !l.isPreview);

  const pv = await call(`/api/v1/learning/lessons/${previewLesson.id}`);
  check("preview lesson public (no auth)", pv.status === 200 && pv.json.entitled === false);
  const priv = await call(`/api/v1/learning/lessons/${privateLesson.id}`);
  check("private lesson blocked for anon (FR-COURSE-003)", priv.status === 403);
  const nonEntitled = await login("tutor2@kodein.test");
  const privAuth = await call(`/api/v1/learning/lessons/${privateLesson.id}`, { cookie: nonEntitled });
  check("private lesson blocked for authed non-entitled (FR-AUTH-004)", privAuth.status === 403);

  // ---- AC-CAT-3: closed class cannot be purchased ----
  const closedBuy = await call("/api/v1/checkout", { method: "POST", cookie: learnerCookie, body: { classSlug: "fullstack-web-batch-0" } });
  check("closed class checkout rejected (BR-009)", closedBuy.status === 400 && closedBuy.json?.error?.code === "CLASS_REGISTRATION_CLOSED", JSON.stringify(closedBuy.json));

  // ---- AC-PAY-1: checkout with snapshot + payment attempt ----
  const checkout = await call("/api/v1/checkout", { method: "POST", cookie: learnerCookie, body: { classSlug: "fullstack-web-batch-1" } });
  check("checkout creates order+payment", checkout.status === 201 && !!checkout.json?.paymentUrl && !!checkout.json?.orderId, JSON.stringify(checkout.json));
  const paymentId = checkout.json.paymentId;
  const orderDetail = await call(`/api/v1/orders/${checkout.json.orderId}`, { cookie: learnerCookie });
  check("order snapshot price = 499000 (BR-014)", orderDetail.json?.items?.[0]?.unitPrice === 499000);
  check("order PENDING before webhook", orderDetail.json?.status === "PENDING");

  const amount = orderDetail.json.items[0].unitPrice;
  const orderNumber = orderDetail.json.orderNumber;
  const payment = orderDetail.json.payments[0];

  // ---- FR-PAY-002: signature required ----
  const badSig = await fetch(BASE + "/api/v1/webhooks/payments/mock", {
    method: "POST", headers: { "content-type": "application/json", "x-mock-signature": "deadbeef" },
    body: JSON.stringify({ eventId: "evt_bad", paymentRef: payment.providerRef, amount, currency: "IDR", status: "SUCCEEDED" }),
  });
  check("webhook with invalid signature rejected (AC-5-8)", badSig.status === 403);

  // ---- amount mismatch ----
  const mismatch = await signedWebhook({ eventId: "evt_amt", paymentRef: payment.providerRef, amount: amount + 1000, currency: "IDR", status: "SUCCEEDED" });
  check("amount mismatch rejected (DR-11)", mismatch.status === 400 && mismatch.json?.error?.code === "AMOUNT_MISMATCH");

  // ---- AC-PAY-2/3: verified webhook fulfills once; duplicate dedupes ----
  const eventId = "evt_e2e_success_1";
  const wh1 = await signedWebhook({ eventId, paymentRef: payment.providerRef, amount, currency: "IDR", status: "SUCCEEDED", paidAt: new Date().toISOString() });
  check("verified webhook fulfills", wh1.status === 201 && wh1.json?.fulfilled === true, JSON.stringify(wh1.json));
  const wh2 = await signedWebhook({ eventId, paymentRef: payment.providerRef, amount, currency: "IDR", status: "SUCCEEDED" });
  check("duplicate webhook deduplicated (BR-007)", wh2.json?.deduplicated === true);

  const orderAfter = await call(`/api/v1/orders/${checkout.json.orderId}`, { cookie: learnerCookie });
  check("order PAID after webhook (FR-PAY-004)", orderAfter.json?.status === "PAID");

  // duplicate checkout while enrolled
  const reBuy = await call("/api/v1/checkout", { method: "POST", cookie: learnerCookie, body: { classSlug: "fullstack-web-batch-1" } });
  check("re-checkout blocked when enrolled (BR-008/TBD-08)", reBuy.status === 400 && reBuy.json?.error?.code === "ALREADY_ENROLLED");

  // ---- AC-PAY-5 / FR-LEARN-001: My Learning ----
  const myLearning = await call("/api/v1/me/learning", { cookie: learnerCookie });
  const enroll = myLearning.json?.[0];
  check("My Learning shows purchase", enroll?.class?.slug === "fullstack-web-batch-1" && enroll?.access?.active === true);

  // ---- FR-LEARN-002/003: lesson access + progress ----
  const lessonData = await call(`/api/v1/learning/lessons/${privateLesson.id}`, { cookie: learnerCookie });
  check("entitled lesson content served", lessonData.json?.entitled === true && !!lessonData.json.enrollmentId);
  const prog = await call(`/api/v1/learning/lessons/${privateLesson.id}/progress`, { method: "POST", cookie: learnerCookie, body: { completed: true } });
  check("progress saved", prog.status === 201 && prog.json?.progress?.status === "COMPLETED");
  const prog2 = await call(`/api/v1/learning/lessons/${privateLesson.id}/progress`, { method: "POST", cookie: learnerCookie, body: { completed: true } });
  check("progress idempotent on replay", prog2.status === 201);
  const curr = await call(`/api/v1/learning/${enroll.enrollmentId}`, { cookie: learnerCookie });
  const currLessons = curr.json?.curriculum?.flatMap((c) => c.sections.flatMap((s) => s.lessons)) ?? [];
  check("curriculum marks completion", currLessons.find((l) => l.id === privateLesson.id)?.progressStatus === "COMPLETED");

  // cross-user isolation (AC-5-5)
  const other = await login("tutor2@kodein.test");
  const cross = await call(`/api/v1/learning/${enroll.enrollmentId}`, { cookie: other });
  check("other user cannot read enrollment (IDOR)", cross.status === 403 || cross.status === 404);

  // ---- FR-TUTOR: scoping ----
  const t1 = await call("/api/v1/tutor/classes", { cookie: other });
  check("unassigned tutor sees no classes (BR-012)", t1.json?.length === 0);
  const tutor = await login("tutor@kodein.test");
  const t2 = await call("/api/v1/tutor/classes", { cookie: tutor });
  const assigned = t2.json?.find((c) => c.slug === "fullstack-web-batch-1");
  check("assigned tutor sees class", !!assigned);
  const roster = await call(`/api/v1/tutor/classes/${assigned.id}`, { cookie: tutor });
  check("tutor sees assigned roster w/ progress", roster.json?.learners?.some((l) => l.email === "learner@kodein.test" && l.progress.completed >= 1));
  const rosterDenied = await call(`/api/v1/tutor/classes/${assigned.id}`, { cookie: other });
  check("unassigned tutor denied roster", rosterDenied.status === 403);
  const learnerTutor = await call("/api/v1/tutor/classes", { cookie: learnerCookie });
  check("learner denied tutor endpoint", learnerTutor.status === 403);

  // ---- admin ----
  const admin = await login("admin@kodein.test");
  const adminReports = await call("/api/v1/admin/reports/summary", { cookie: admin });
  check("admin reports accessible", adminReports.status === 200 && adminReports.json?.paidOrders >= 1);
  const learnerReports = await call("/api/v1/admin/reports/summary", { cookie: learnerCookie });
  check("learner denied admin endpoint (AC-5-6)", learnerReports.status === 403);

  const progs = await call("/api/v1/admin/programs", { cookie: admin });
  const programId = progs.json?.[0]?.id;
  const newClass = await call("/api/v1/admin/classes", { method: "POST", cookie: admin, body: { programId, name: `E2E Batch ${Date.now()}`, description: "e2e", priceAmount: 100000 } });
  check("admin creates draft class", newClass.status === 201);
  const publishFail = await call(`/api/v1/admin/classes/${newClass.json.id}/publish`, { method: "POST", cookie: admin });
  check("publish blocked without courses (FR-ADM-003)", publishFail.status === 400 && publishFail.json?.error?.code === "PUBLISH_VALIDATION_FAILED");

  const selfRole = await call(`/api/v1/admin/users/${admin.json?.id ?? "x"}/roles`, { method: "POST", cookie: admin, body: { roleCode: "SUPER_ADMIN", action: "ADD" } });
  const meAdmin = await call("/api/v1/auth/me", { cookie: admin });
  const selfRole2 = await call(`/api/v1/admin/users/${meAdmin.json.id}/roles`, { method: "POST", cookie: admin, body: { roleCode: "SUPER_ADMIN", action: "ADD" } });
  check("self role-assign forbidden (Rule 15)", selfRole2.status === 400 && selfRole2.json?.error?.code === "SELF_ROLE_CHANGE_FORBIDDEN");

  // close registration then verify learner purchase blocked (UC-11)
  const closeReg = await call(`/api/v1/admin/classes/${assigned.id}/close-registration`, { method: "POST", cookie: admin });
  check("admin closes registration", closeReg.status === 201);
  const myLearning2 = await call("/api/v1/me/learning", { cookie: learnerCookie });
  check("existing learner keeps access after close (BR-009)", myLearning2.json?.[0]?.access?.active === true);
  await call(`/api/v1/admin/classes/${assigned.id}/open-registration`, { method: "POST", cookie: admin });

  // revoke then re-grant (FR-ENR-005)
  const enrollments = await call(`/api/v1/admin/enrollments?classId=${assigned.id}`, { cookie: admin });
  const target = enrollments.json?.find((e) => e.user?.email === "learner@kodein.test");
  const revoked = await call(`/api/v1/admin/enrollments/${target.id}/revoke`, { method: "POST", cookie: admin, body: { reason: "e2e" } });
  check("admin revokes enrollment (audited)", revoked.status === 201);
  const deniedAfterRevoke = await call(`/api/v1/learning/lessons/${privateLesson.id}`, { cookie: learnerCookie });
  check("revoked entitlement denies lesson (FR-ENR-004)", deniedAfterRevoke.status === 403);
  const users = await call("/api/v1/admin/users?q=learner@kodein.test", { cookie: admin });
  const grant = await call("/api/v1/admin/enrollments/grant", { method: "POST", cookie: admin, body: { userId: users.json[0].id, classId: assigned.id, reason: "e2e restore" } });
  check("admin re-grants access", grant.status === 201);
  const restored = await call(`/api/v1/learning/lessons/${privateLesson.id}`, { cookie: learnerCookie });
  check("access restored after manual grant", restored.status === 200);

  // audit trail exists (FR-AUDIT-001)
  const audit = await call("/api/v1/admin/audit", { cookie: admin });
  const actions = (audit.json ?? []).map((a) => a.action);
  check("audit log records sensitive actions", actions.includes("enrollment.revoked") && actions.includes("class.registration.closed") && actions.some((a) => a.startsWith("payment.")), JSON.stringify(actions.slice(0, 6)));

  // failed payment path (FR-PAY-005)
  const learner2 = await login("tutor2@kodein.test");
  const co2 = await call("/api/v1/checkout", { method: "POST", cookie: learner2, body: { classSlug: "fullstack-web-batch-1" } });
  if (co2.status === 201) {
    const od = await call(`/api/v1/orders/${co2.json.orderId}`, { cookie: learner2 });
    const pay2 = od.json.payments[0];
    const whFail = await signedWebhook({ eventId: "evt_e2e_fail_1", paymentRef: pay2.providerRef, amount: pay2.amount, currency: "IDR", status: "FAILED" });
    check("failed webhook does not grant access", whFail.json?.rejected === true);
    const ml2 = await call("/api/v1/me/learning", { cookie: learner2 });
    check("no enrollment for failed payment (FR-PAY-005)", !(ml2.json ?? []).some((e) => e.class?.slug === "fullstack-web-batch-1"));
  } else {
    check("second user checkout created", false, JSON.stringify(co2.json));
  }

  console.log(`\n===== RESULTS: ${passed} passed, ${failed} failed =====`);
  await prisma.$disconnect();
  if (fails.length) { console.log("Failed:", fails.join(" | ")); process.exit(1); }
};

main().catch((e) => { console.error("E2E crashed:", e); process.exit(1); });
