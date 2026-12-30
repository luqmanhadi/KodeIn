# Phase 1 — Project Foundation

## Objective

Set up a clean, maintainable development foundation for the learning platform based on the approved Phase 0 documentation.

## Precondition

Do not proceed unless:
- Phase 0 documentation has been reviewed and approved.
- The repository's intended architecture and package structure are clear.
- Any foundational business decisions required for setup are resolved or safely isolated.

## Tasks

1. Inspect the repository and preserve existing work.
2. Establish the agreed monorepo or repository structure. Do not introduce a monorepo tool without justification.
3. Set up the frontend using the approved Next.js and TypeScript approach.
4. Set up the backend using NestJS and TypeScript.
5. Configure PostgreSQL and Prisma.
6. Configure local development using Docker Compose where appropriate.
7. Add environment configuration and `.env.example` with placeholders only.
8. Configure formatting, linting, type checking, and test runners.
9. Add health-check endpoints for services where appropriate.
10. Add initial CI workflow if the repository uses CI.
11. Create a consistent frontend design-system foundation using Tailwind CSS and shadcn/ui.
12. Add baseline logging and error-handling conventions.
13. Document local setup, scripts, architecture, and troubleshooting.

## Architecture requirements

- Prefer a modular monolith.
- Keep frontend and backend responsibilities clearly separated.
- Use environment variables for configuration.
- Never commit credentials or real secrets.
- Avoid unnecessary infrastructure and dependencies.
- Do not implement authentication, payment, or learning business features in this phase unless a minimal scaffold is essential.

## Tests and validation

Run all available:
- Install/build checks
- Lint
- Type checks
- Unit test baseline
- Docker service startup and health checks, if configured

## Acceptance criteria

- A developer can follow the README to run the application locally.
- Frontend and backend start successfully.
- Database connection works.
- Prisma can validate and apply the initial empty/baseline schema.
- Environment examples are complete but contain no secrets.
- Lint, type-check, and build commands are documented and pass.
- No unrelated files or existing functionality are broken.

## Completion report

Report architecture decisions, folder structure, commands run, test results, files changed, and known limitations. Stop for review before Phase 2.
