# Phase 0 — Documentation Audit & Markdown Baseline

Use this prompt after loading `00-master-instructions.md`.

## Objective

Audit the supplied product documentation and turn it into a clear, traceable Markdown documentation baseline before any product implementation begins.

## Input

The source document should be located at:

`docs/reference/Learning_Platform_Product_Documentation_v1.0.docx`

If the file is not present, stop and report the missing file. Do not fabricate its contents.

## Tasks

### 1. Inspect the repository
- Review the current folder structure.
- Identify existing documentation and code.
- Do not delete or overwrite existing files without explaining why.

### 2. Read and audit the source document
Review the complete source document, including:
- PRD
- SRS
- Technical documentation
- Business rules
- ERD / database design
- API inventory
- Codex implementation guide
- Open decisions and acceptance criteria

Check for:
- Contradictory requirements
- Ambiguous terminology
- Missing actors or permissions
- Missing business states and transitions
- Incomplete payment/access flows
- Missing edge cases
- Requirements that are not testable
- Technical decisions that are presented as facts but are only proposals

### 3. Create canonical Markdown files

Create the following structure. Adapt only if the repository already has a better established structure; explain any deviation.

```text
docs/
├── README.md
├── product/
│   ├── PRD.md
│   ├── SRS.md
│   ├── BUSINESS_RULES.md
│   ├── USER_ROLES_AND_PERMISSIONS.md
│   └── ACCEPTANCE_CRITERIA.md
├── technical/
│   ├── TECHNICAL_ARCHITECTURE.md
│   ├── DATABASE_DESIGN.md
│   ├── API_SPECIFICATION.md
│   └── SECURITY_AND_AUTHORIZATION.md
├── delivery/
│   ├── MVP_SCOPE_AND_ROADMAP.md
│   ├── IMPLEMENTATION_PHASES.md
│   └── CODEX_GUIDE.md
├── decisions/
│   ├── OPEN_DECISIONS.md
│   └── ADR/
└── reference/
    └── Learning_Platform_Product_Documentation_v1.0.docx
```

### 4. Documentation quality requirements
- Preserve all meaningful requirements from the source.
- Do not shorten content in a way that removes constraints or edge cases.
- Use consistent domain terminology: Program, Class/Cohort, Course, Enrollment, Order, Payment, Entitlement.
- Mark unconfirmed decisions as `TBD`.
- Distinguish confirmed requirements from recommendations and assumptions.
- Assign stable IDs to requirements where practical, such as `FR-AUTH-001`, `BR-PAY-001`, and `NFR-SEC-001`.
- Add traceability from requirements to acceptance criteria and relevant API/database areas where possible.
- Record the source section/page if it can be identified.
- Do not invent policies, prices, durations, providers, or workflows.

### 5. Create an audit report

Create `docs/DOCUMENTATION_AUDIT.md` containing:
- Executive summary
- Documents created
- Requirements coverage
- Contradictions found
- Ambiguities found
- Missing requirements
- Open decisions requiring product-owner input
- Risks if implementation proceeds without clarification
- Recommendations, clearly separated from confirmed requirements

### 6. Validate consistency

At minimum, verify that:
- Google login is not treated as paid-content entitlement.
- Payment verification is server-side.
- Enrollment and entitlement are separate concepts.
- Program, Class/Cohort, and Course are not conflated.
- Published status and registration status are separate.
- Role permissions are enforced by backend APIs.
- Content-access duration is not assumed if still undecided.

## Constraints

- Do not implement application features.
- Do not generate speculative production code.
- Do not make irreversible repository changes.
- Do not resolve business decisions on behalf of the product owner.
- Do not remove or silently rewrite source requirements.

## Completion report

When finished, report:
1. Files created or updated.
2. Important findings and conflicts.
3. All decisions that need product-owner confirmation.
4. Any source content that could not be extracted or interpreted.
5. Recommended next step.

Then stop and wait for approval.
