# Documentation Audit — Phase 0 Report

| Field | Value |
|---|---|
| Phase | 0 — Documentation Audit |
| Date | 2026-12-29 |
| Auditor | Engineering (Phase 0 execution) |
| Source | `docs/reference/Learning_Platform_Product_Documentation_v1.0.docx` (v1.0.0, 28 Dec 2026) + `learning-platform-prompts.zip` (8 prompts) |
| Repository state | **Empty of code.** Only the DOCX, the prompt zip, and now `docs/`. No existing implementation to preserve or conflict with. |
| Status | Complete — awaiting product-owner review and approval |

---

## 1. Executive Summary

The supplied documentation is **unusually strong for a pre-implementation baseline**: the core
paid-access business flow is coherent, the critical invariants (payment verification,
idempotency, entitlement-based access, publication/registration separation) are stated
consistently across PRD, SRS, and TechDoc, and unresolved items are mostly flagged as TBD rather
than hidden.

The audit found **no fatal contradictions** in the confirmed rules, but found:

- **1 direct internal inconsistency** (seat-capacity rule vs undefined pending-payment behavior —
  acknowledged in source but architecturally unresolved),
- **~8 soft inconsistencies** (tables/entities referenced in one section but undefined in another;
  persona capability vs requirement priority; ID conventions vs stated API rules),
- **23 requirement gaps** (missing flows, undefined enums, missing endpoints, missing entities),
- **~24 open business decisions** requiring product-owner confirmation (12 tracked in the source
  itself, 12 derived by this audit),
- **5 known-technical decisions** (PK strategy, money representation, session strategy, webhook
  event storage, media asset model) that engineering should record as ADRs.

**None of these block Phase 1 (foundation) or Phase 2 (auth)** if the flagged items are isolated
behind abstractions. **Phase 4 (payments) must not reach production** until TBD-02 (gateway),
TBD-05 (refund), TBD-01 (access duration), TBD-06 (seat reservation), and GAP-23 (privacy
policy) are confirmed.

## 2. Documents Created

| File | Content |
|---|---|
| `docs/README.md` | Index, status legend, source-of-truth hierarchy, glossary, ID conventions |
| `docs/product/PRD.md` | Vision, positioning, personas, business model, modules, journeys, metrics, releases |
| `docs/product/SRS.md` | 46 functional requirements (FR-*), 13 NFRs, actors, state models, use cases + gap appendix |
| `docs/product/BUSINESS_RULES.md` | BR-001…016 + 14 design rules (DR-*) with dependency map to open decisions |
| `docs/product/USER_ROLES_AND_PERMISSIONS.md` | Role definitions, permission model, permission matrix, Tutor≠Instructor distinction |
| `docs/product/ACCEPTANCE_CRITERIA.md` | AC-AUTH/PAY/CAT flows + 12-point MVP acceptance gate + security test expectations |
| `docs/product/REQUIREMENTS_TRACEABILITY.md` | Requirement → AC → API → DB → test-level matrix |
| `docs/technical/TECHNICAL_ARCHITECTURE.md` | Principles, stack, modules, payment/entitlement flow, environments, testing |
| `docs/technical/DATABASE_DESIGN.md` | Logical model (7 domains, ~30 entities), conventions, gaps (DM-*) |
| `docs/technical/API_SPECIFICATION.md` | Conventions, error envelope, 25-endpoint inventory + 13 missing endpoint groups |
| `docs/technical/SECURITY_AND_AUTHORIZATION.md` | OAuth design, RBAC enforcement, webhook/media security, audit |
| `docs/delivery/MVP_SCOPE_AND_ROADMAP.md` | Module matrix, releases, non-goals, production blockers |
| `docs/delivery/IMPLEMENTATION_PHASES.md` | Phases 0–8 with objectives, decisions, exit criteria |
| `docs/delivery/CODEX_GUIDE.md` | Operating rules, structures, standards, DoD, task template |
| `docs/decisions/OPEN_DECISIONS.md` | Consolidated register: OD-01…09 + TBD-01…12 + D-13…D-26 |
| `docs/decisions/ADR/README.md` + `ADR/0001-documentation-baseline.md` | ADR scaffold + baseline ADR |
| `docs/reference/…` | Original DOCX (copy), plain-text extraction, prompt pack (verbatim) |

The original root-level `Learning_Platform_Product_Documentation_v1.0.docx` was **copied, not
moved** — no existing file was modified or deleted. The root copy can be removed after approval.

## 3. Requirements Coverage

Extraction coverage of the source document:

| Source area | Extracted to | Coverage |
|---|---|---|
| Part I PRD (§1–10) | `product/PRD.md` | Complete |
| Part II SRS §2–3 (actors, FRs) | `product/SRS.md` | Complete (46 FRs preserved with IDs/priorities) |
| Part II SRS §4 (business rules) | `product/BUSINESS_RULES.md` | Complete (BR-001…016) |
| Part II SRS §5–6 (states, use cases) | `product/SRS.md` | Complete |
| Part II SRS §7 (acceptance criteria) | `product/ACCEPTANCE_CRITERIA.md` | Complete |
| Part II SRS §8–9 (NFRs, validation) | `product/SRS.md` | Complete (NFR-001…013) |
| Part III TechDoc §1–5 (architecture) | `technical/TECHNICAL_ARCHITECTURE.md` | Complete |
| Part III §6–8 (data model) | `technical/DATABASE_DESIGN.md` | Complete + gap annotations |
| Part III §9 (auth/RBAC) | `technical/SECURITY_AND_AUTHORIZATION.md` + roles doc | Complete |
| Part III §10 (payment integration) | `technical/TECHNICAL_ARCHITECTURE.md` §6 | Complete |
| Part III §11 (API) | `technical/API_SPECIFICATION.md` | Complete + gap analysis |
| Part III §12–17 (media, notifications, security, deploy, observability, testing) | Architecture/Security docs | Complete |
| Part IV Codex Guide | `delivery/CODEX_GUIDE.md` | Complete |
| Appendix A–C (glossary, open decisions, gate) | README glossary, OPEN_DECISIONS, ACCEPTANCE_CRITERIA | Complete |

No source requirement was dropped. Nothing was invented: every GAP-*/D-*/DM-* item is a
**missing or under-specified area**, not a new policy.

## 4. Contradictions Found

| # | Severity | Contradiction | Resolution status |
|---|---|---|---|
| C-1 | High | **Capacity rule vs pending-payment behavior.** BR-010 prohibits exceeding capacity, but whether a seat is consumed while payment is pending is explicitly TBD-06. Concurrent checkouts of the last seat cannot be implemented correctly without this decision. | Registered (TBD-06). Implementation must isolate a seat-policy abstraction; production checkout blocked until decided. |
| C-2 | Medium | **Price placement.** Data model hardcodes `price_amount`/`currency` on `classes`, while TBD-07 leaves program-vs-class price ownership open, and `order_items.item_type` + checkout route `/checkout/:programOrClassId` imply both may be purchasable. | Registered (TBD-07, GAP-11). Schema change likely when decided — flagged before first migration. |
| C-3 | Medium | **Attendance priority.** Tutor persona lists attendance as a core capability; FR-TUTOR-004 is priority *Could*. | Registered (GAP-03). Treated as non-gate for MVP. |
| C-4 | Medium | **Tutor/Instructor distinction.** TechDoc §9.2 defines them as distinct roles with different scopes, while TBD-09 questions whether they are distinct in MVP. | Documented as *proposed* distinction; decision pending (TBD-09). |
| C-5 | Low | **Opaque IDs rule vs inventory.** API rule forbids exposing internal IDs "where opaque IDs/slugs are more appropriate", yet `GET /classes/:id` uses a raw ID and the class table has no slug. | Registered (Phase 3 design: add class slug). |
| C-6 | Low | **Actor table vs RBAC.** SRS actor list omits Super Admin (present in TechDoc §9.2) and the System actor needed for reconciliation/window transitions. | GAP-01, GAP-02 — SRS annotated. |
| C-7 | Low | **Module table vs data model.** Program & Class module claims ownership of `class_schedules`, which is absent from the data model (only `live_sessions` exists). | GAP-13/DM-8 — reconcile in Phase 3. |
| C-8 | Low | **Lesson types vs Phase 2 tables.** FR-COURSE-002 (Must) includes quiz/assignment lesson types, but authoring tables are Phase 2 and quiz/assignment *behavior* is Phase 2. | Clarified in SRS/DB docs: MVP supports lesson *type metadata*; quiz/assignment authoring/completion deferred. |

## 5. Ambiguities Found

| # | Ambiguity | Where | Decision needed |
|---|---|---|---|
| A-1 | Purchase unit: program, class, or both (`item_type`, checkout route, BM-05) | GAP-11 / D-14 | TBD-07-adjacent, Phase 3/4 |
| A-2 | Entitlement `resource_type` values never enumerated (class? course? lesson?) — determines the core access-check implementation | GAP-12 / DM-5 | Phase 4 design + owner confirm |
| A-3 | Registration status: admin-set vs time/capacity-derived precedence; automation of Open/Closed/Full transitions | GAP-05 / D-17 | Phase 3/4 |
| A-4 | Effective learner curriculum when both `program_courses` and `class_courses` exist | GAP-19 / D-19 | Phase 3 |
| A-5 | Free-program enrollment flow (BM-01 allows free; no flow exists) | GAP-08 / D-15 | Phase 4 |
| A-6 | "Tutor & Live Session: Phase 2 / limited MVP" — exact MVP boundary undefined | GAP-16 / D-20 | Phase 6 |
| A-7 | Delivery mode enum values and valid combinations ("Exact combinations TBD") | GAP-17 | Phase 3 |
| A-8 | Entitlement `Scheduled` → `Active` trigger; Enrollment `Completed` trigger | GAP-07, GAP-06 | TBD-01 / TBD-12 |
| A-9 | Session strategy "where cookie-based auth is selected" — selection never made | GAP-22 / D-26 | Phase 2 ADR |
| A-10 | Preview lessons (`is_preview`) serving rule for non-entitled users — stated in schema, never in requirements | GAP-18 | Phase 5 |
| A-11 | `class_tutors.assignment_type` and `live_sessions.status` enum values | DB doc notes | Phase 3 |
| A-12 | Notification "reminder cadence TBD" and channel priorities (in-app vs email) | D-24 | Phase 4/5 |

## 6. Missing Requirements (summary — full detail in SRS Appendix A + OPEN_DECISIONS)

- **Free enrollment flow** (GAP-08).
- **Order number generation** (GAP-09) and pagination default/max sizes.
- **Provider webhook event store** — source requires persisting event IDs with uniqueness, but no table exists for it; `payments.raw_event_reference` alone cannot dedupe out-of-order/duplicate events across attempts (GAP-10/DM-9).
- **Notification tables** (`notifications`, `notification_deliveries` referenced but undefined) (GAP-10b/DM-11).
- **`media_assets` table** — referenced by `lessons.media_asset_id`, undefined (GAP-14/DM-7).
- **13 endpoint groups** required by FRs but absent from the API inventory, incl. admin user management, admin content CRUD, reports, own-order history, learner schedule (GAP-15).
- **First Super Admin bootstrap** (GAP-20) — no registration path to admin exists by design; a bootstrap procedure is required.
- **Account deletion/anonymization lifecycle** (SRS §5.1 TBD; GAP-23).
- **Platform `/admin/settings` scope** (GAP-21).
- **Privacy notice/retention policy** required by NFR-005 but absent from the source's own open-decisions register (GAP-23).

## 7. Open Decisions Requiring Product-Owner Input

Consolidated in [decisions/OPEN_DECISIONS.md](decisions/OPEN_DECISIONS.md) — **26 items**:

- Source-tracked: OD-01…09, TBD-01…12 (with overlap: OD-01≈TBD-01, OD-02≈TBD-02, OD-03≈TBD-03, OD-04≈TBD-04, OD-06≈TBD-05, OD-07≈TBD-06).
- Audit-derived: D-13…D-26 (tax display, purchase unit, free enrollment, completion triggers, registration automation, curriculum inheritance, tutor MVP boundary, settings scope, privacy policy, admin bootstrap, email provider, hosting, session strategy).

**Recommended confirmation order** (earliest phase that needs each):

1. Before Phase 2: TBD-09 (tutor/instructor), OD-09 (Google restrictions), TBD-11 (language/currency/TZ), GAP-20/D-23 (admin bootstrap — can default to recommended seed approach).
2. Before Phase 3: TBD-07 + GAP-11 (price/purchase unit), GAP-17 (delivery modes), D-17 (registration automation), D-19 (curriculum inheritance).
3. Before Phase 4 production: **TBD-02 (gateway), TBD-05 (refund), TBD-01 (access duration), TBD-06 (seat reservation), TBD-08 (repeat purchase), D-13 (tax), GAP-23 (privacy)**.
4. Before Phase 5/6: TBD-03 (video), TBD-04 (live provider), D-24 (notifications), D-20 (tutor MVP boundary).
5. Before Phase 8: TBD-10 (admin MFA), D-25 (hosting), TBD-12 (certificates, Phase 7).

## 8. Risks if Implementation Proceeds Without Clarification

| Risk | Consequence | Mitigation in plan |
|---|---|---|
| Schema built on class-level pricing, then TBD-07 decides program-level | Destructive migration of orders/classes | Flagged as pre-migration decision in Phase 1/3 |
| Entitlement granularity guessed wrong | Rewrite of every access check + security tests | Defer access-check implementation to Phase 4 with explicit DM-5 decision |
| Webhook dedupe relies on single column | Duplicate enrollments under provider retries (violates BR-007/008) | DM-9 event table is mandatory Phase 4 deliverable |
| Seat overselling during payment window | BR-010 violated at launch | TBD-06 gated before real payments |
| Refund behavior invented | Legal/financial exposure | TBD-05 gated before production |
| Tutor/Instructor roles guessed | RBAC rework + audit history pollution | TBD-09 before Phase 2 role seeding |
| Privacy policy absent | Compliance exposure at launch | GAP-23 as Phase 8 gate |

## 9. Recommendations (NOT confirmed requirements)

1. **Approve this baseline as the working source of truth**; freeze the DOCX as reference.
2. **Decide the Phase 2/3 blockers first** (order in §7) — they are cheap to decide now and expensive to change later.
3. Keep the **modular monolith** with the 11 documented domain modules; resist premature service extraction.
4. Adopt **UUID PKs + integer minor units for money** as Phase 1 ADR defaults unless the owner objects (DM-1/DM-2).
5. Build Phase 4 behind a **payment-provider interface** so sandbox work can start before TBD-02 is final.
6. Add the **missing entities** (media_assets, payment_events, notifications) during their owning phase's design, not up front.
7. Treat **Appendix C gate + AC-5 security tests** as the release definition; do not soften.
8. Schedule a **product-owner decision session** covering the 7 production blockers before Phase 4 starts.

## 10. Content That Could Not Be Extracted or Interpreted

- None. The DOCX converted cleanly (1,267 lines, ~61 KB text). All sections, tables, and
  appendices were readable; no figures/diagrams were lost beyond ASCII diagrams preserved verbatim.
- The prompt pack zip extracted cleanly (9 files); contents were consistent with the master
  prompt and DOCX — no additional contradictions found beyond those listed above.

## 11. Consistency Validation (Phase 0 prompt §6)

| Check | Result |
|---|---|
| Google login is not treated as paid-content entitlement | ✅ Consistent across PRD §1/Scope note, FR-AUTH-004, BR-005, AC-AUTH-3, gate #2, Security doc §1 |
| Payment verification is server-side | ✅ BR-006, FR-PAY-001/002/004, TechDoc flow §6.1, gate #4/5 |
| Enrollment and entitlement are separate concepts | ✅ DR-03, DR-04, separate tables/status enums, separate FR groups (ENR) |
| Program, Class/Cohort, Course not conflated | ✅ DR-01/DR-02, separate tables; two soft spots flagged (price placement C-2, curriculum inheritance A-4) |
| Published status ≠ registration status | ✅ FR-ADM-004, BR-002, separate status models (SRS §5.2/5.3) — automation gap flagged (A-3) |
| Role permissions enforced by backend APIs | ✅ FR-AUTH-006, NFR-001, Security doc §2, Codex rules |
| Content-access duration not assumed | ✅ TBD-01 preserved as open; BR-016 annotated; entitlement dates left decision-dependent (GAP-07) |

## 12. Completion Checklist (Phase 0 prompt §Task-5)

- [x] Repository inspected (empty of code; inputs preserved)
- [x] Source document fully read and audited (PRD/SRS/TechDoc/Codex/appendices)
- [x] Canonical Markdown structure created per spec (+ reference/ additions)
- [x] Stable IDs assigned; original IDs preserved; new IDs namespaced (GAP/D/DM)
- [x] Traceability matrix established
- [x] Audit report written (this file)
- [x] Consistency checks executed (§11)
- [x] No features implemented; no business decisions invented
- [x] No existing files modified or deleted

---

**Next step:** product owner reviews `docs/DOCUMENTATION_AUDIT.md` + `docs/decisions/OPEN_DECISIONS.md`,
confirms or defers the flagged decisions (minimum: the §7 order-1 items), and approves the baseline.
Upon approval, Phase 1 (Project Foundation) may begin.
