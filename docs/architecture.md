# Architecture

## Components

1. Web (`apps/web`): Next.js app for auth, dashboard, generation flow, and editor UI.
2. API (`apps/api`): Express service for auth exchange, ingestion, AI orchestration, queueing, and finalize logic.
3. Inngest (`apps/api/src/inngest`): event-driven background job execution for image generation.
4. Convex (`convex`): persistence layer for users/projects/jobs/variants/finals.
5. Cloudflare R2: binary image storage for variants and final assets.

## Main flow

1. User authenticates with Google via NextAuth.
2. Web obtains short-lived exchange token via `/api/auth/exchange-token` and exchanges at Express `/v1/auth/exchange`.
3. User submits YouTube URL + optional transcript.
4. API fetches YouTube metadata/comments, calls OpenRouter through Vercel AI SDK for brief + concepts, stores project in Convex.
5. User requests generation; API creates Convex jobs and emits Inngest events.
6. Inngest function generates variants using Nano Banana, uploads to R2, stores scored variants + job completion in Convex.
7. Web polls jobs and renders signed image URLs.
8. User finalizes selected variant; API generates high-quality final image, uploads to R2, stores final asset.

## Credit model (free beta)

- Analyze: -1 credit
- Generate: -1 credit per concept variant
- Monthly reset via Convex cron
