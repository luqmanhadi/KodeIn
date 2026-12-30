# Deployment Options

## Recommended MVP Setup

| Layer | Recommended service | Reason |
|---|---|---|
| Next.js web | Vercel Hobby or Cloudflare Pages/OpenNext | Current Next.js app deploys with minimal changes. |
| NestJS API | Render free web service for staging/demo | Runs the current Node/Nest application without an architectural rewrite. Free instances may sleep. |
| PostgreSQL | Neon or Supabase free PostgreSQL | Managed PostgreSQL with a free development tier. Verify current quotas before production. |
| Redis/BullMQ | Omit for the current MVP or use Upstash free tier | Redis is not required by the current synchronous fulfillment slice. |
| DNS/CDN | Cloudflare Free | DNS, TLS, proxying, caching, and basic protection. |

## Is Cloudflare Free?

Yes, Cloudflare has useful free products, but they are not the same as a free always-on
NestJS server:

- **Cloudflare DNS/CDN:** free for the basic plan and a good choice for the domain layer.
- **Cloudflare Pages:** suitable for static/SSR frontend deployments, depending on the Next.js
  adapter and runtime features used.
- **Cloudflare Workers:** has a free request quota, but the current NestJS Express application
  cannot be deployed there unchanged. It would need a Workers-compatible adapter or an API
  rewrite to a Workers-native framework.
- **Cloudflare R2:** useful later for assets/video files; check current storage and operation
  quotas before relying on the free allowance.

## Fastest Demo Deployment

1. Deploy `apps/web` to Vercel.
2. Deploy `apps/api` as a Node web service on Render.
3. Create a Neon or Supabase PostgreSQL database.
4. Set `DATABASE_URL` and API secrets in the backend service.
5. Set `NEXT_PUBLIC_API_URL` in the frontend service.
6. Put the domain behind Cloudflare DNS.

This keeps the existing NestJS architecture and avoids a premature backend rewrite.

## Production Recommendation

Do not base production planning on free tiers. Free services commonly include sleep,
quotas, limited logs, limited backups, and no SLA. Before real payments, use:

- Paid managed PostgreSQL with automated backups and tested restore.
- Always-on API runtime with observability.
- Managed object/video storage.
- A real payment provider and webhook monitoring.
- Separate staging and production environments.

## Current Blockers Before Public Launch

- Replace mock payment provider with Midtrans or Xendit.
- Configure Google OAuth production credentials and redirect URIs.
- Choose video strategy. YouTube embed is acceptable for MVP/unlisted content but does not
  provide strong access control.
- Configure CORS, cookie domain, HTTPS, secret management, and database backups.
- Resolve the remaining decisions in `docs/decisions/OPEN_DECISIONS.md`.
