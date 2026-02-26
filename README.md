# AI Thumbnail Generator

Production MVP monorepo for AI-powered thumbnail generation:

- `apps/web`: Next.js frontend (Vercel)
- `apps/api`: Express API (Railway)
- `apps/api/src/inngest`: Inngest background job handlers
- `packages/shared`: shared Zod schemas/types
- `convex`: Convex schema and functions

## Quick start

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

## Core API endpoints

- `POST /v1/auth/exchange`
- `POST /v1/videos/analyze`
- `POST /v1/projects/:projectId/generate`
- `GET /v1/jobs/:jobId`
- `POST /v1/projects/:projectId/finalize`
- `GET /v1/projects/:projectId`

## Notes

- Frontend contains only auth/helper route handlers; product APIs are in Express.
- Convex is used as the application database/state layer.
- Cloudflare R2 stores generated and finalized images.
- Gemini handles analysis/copy strategy.
- Nano Banana API handles image generation.
- Inngest handles background generation jobs.
