# Kodein Learning Platform

Vertical-slice MVP for a digital learning and mentoring platform.

## Current Implementation

- Next.js web app with public catalog, learner panel, admin panel, and tutor panel.
- NestJS REST API with PostgreSQL and Prisma.
- Google OAuth route scaffold plus development-only passwordless dev login.
- RBAC and resource-level authorization.
- Program, class/cohort, course, section, lesson, tutor assignment, and schedule data.
- Checkout with a mock payment provider for local sandbox use.
- Signed payment webhook verification and idempotent fulfillment.
- Enrollment and class-scoped entitlement access control.
- Lesson progress and resume metadata.
- Admin reports, audit logs, enrollment revoke/re-grant, and tutor roster scoping.

## Local Requirements

- Node.js 20+
- PostgreSQL 14+
- Docker is optional for the current local setup.

The current development database is configured through `apps/api/.env`.
Copy `.env.example` for a new environment and never commit real secrets.

## Run Locally

```bash
npm install

# API database
npm run db:migrate
npm run db:seed

# Build API and run it on port 3002
npm run build:api
node apps/api/dist/main.js

# In a second terminal, run the web app on port 3000
npm run dev:web
```

The API can also be run in watch mode after building:

```bash
npm run build:watch -w apps/api
node --watch apps/api/dist/main.js
```

## Demo Accounts

Development-only login is available at `/login`:

- `learner@kodein.test`
- `tutor@kodein.test`
- `admin@kodein.test`

Dev login must remain disabled in production. Configure Google OAuth values in the API
environment to enable the real Google authentication path.

## Verification

```bash
npm test -w apps/api
npm run typecheck -w apps/web
npm run build -w apps/web
node scripts/e2e-api.mjs
```

The API E2E script covers authentication, public visibility, entitlement access, checkout,
webhook signature validation, webhook idempotency, payment failures, tutor scoping, admin RBAC,
audit logging, revoke/re-grant, and IDOR protection.

## Working Defaults

The following are local MVP defaults and remain documented product decisions/TBDs:

- Mock payment provider instead of Midtrans/Xendit.
- IDR prices at class level.
- Class-only purchase unit.
- Perpetual content access by default.
- Class-scoped entitlements.
- Bahasa Indonesia / IDR / Asia/Jakarta defaults.

See `docs/decisions/OPEN_DECISIONS.md` before production payment activation.

## Known Limitations

- Payment provider is mock-only; no real-money integration yet.
- Video playback currently uses a placeholder player; managed streaming provider is not selected.
- Google OAuth requires credentials and redirect configuration.
- Redis/BullMQ reconciliation jobs are not wired; fulfillment is synchronous and transactional for the MVP slice.
- Assignment, quiz, grading, certificate, refund automation, and attendance workflows remain deferred.
