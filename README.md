# AI Thumbnail Generator

Production MVP monorepo for AI-powered thumbnail generation:

- `apps/web`: Next.js frontend (Vercel)
- `apps/api`: Express API (Railway)
- `apps/api/src/inngest`: Inngest background job handlers
- `packages/shared`: shared Zod schemas/types
- `convex`: Convex schema and functions

## Quick start

### Local demo runtime

Run the complete product flow locally without Google OAuth, Convex, R2, OpenRouter, Nano Banana, or YouTube credentials:

```bash
APP_RUNTIME_MODE=demo NEXTAUTH_URL=http://localhost:3000 NEXT_PUBLIC_API_BASE_URL=http://localhost:4000 npm run dev:web
APP_RUNTIME_MODE=demo WEB_ORIGIN=http://localhost:3000 API_PUBLIC_BASE_URL=http://localhost:4000 npm run dev:api
```

The demo runtime supports:

- sign in through a local demo auth provider
- analyze a YouTube URL with deterministic fallback context
- generate variants using local image rendering
- finalize and download the composed thumbnail

### Live runtime

1. Install dependencies:

```bash
npm install
```

2. Configure environment files:

- `apps/web/.env.local`
- `apps/api/.env`

Copy from the `.env.example` files in each app and set your Inngest keys in `apps/api/.env`.

3. Run services in separate terminals:

```bash
npm run dev:web
npm run dev:api
npm run dev:inngest
```

## Smoke test

Run the browser smoke test for `login -> analyze -> generate -> finalize`:

```bash
npm run test:e2e
```

## Core API endpoints

- `POST /v1/auth/exchange`
- `POST /v1/videos/analyze`
- `POST /v1/projects/:projectId/generate`
- `GET /v1/jobs/:jobId`
- `POST /v1/projects/:projectId/finalize`
- `GET /v1/projects/:projectId`

## Notes

- Frontend contains only auth/helper route handlers; product APIs are in Express.
- In live mode, Convex is used as the application database/state layer.
- In live mode, Cloudflare R2 stores generated and finalized images.
- In live mode, Vercel AI SDK + OpenRouter handle analysis/copy strategy.
- In live mode, Nano Banana handles image generation.
- In live mode, Inngest handles background generation jobs.
- In demo mode, the API swaps to a local in-memory project store plus deterministic image generation so the full studio can be exercised end to end.
