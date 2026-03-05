# Deployment Guide

This guide is for live runtime deployment. For local end-to-end rehearsal without third-party credentials, use `APP_RUNTIME_MODE=demo` and run the web/API locally.

## 1) Convex

1. Install Convex CLI:

```bash
npm i -g convex
```

2. Authenticate and create deployment:

```bash
convex login
convex dev
```

3. Copy generated deployment URL into:

- `apps/api/.env` -> `CONVEX_URL`

## 2) Cloudflare R2

1. Create an R2 bucket (private).
2. Create API tokens (access + secret).
3. Configure in API env:

- `R2_ENDPOINT`
- `R2_ACCESS_KEY_ID`
- `R2_SECRET_ACCESS_KEY`
- `R2_BUCKET_NAME`

## 3) API on Railway

1. Create one Railway service for API.
2. Point the service to this repository.
3. Set working directory: `apps/api`
4. Add env vars from `apps/api/.env.example`.
5. Keep `REDIS_URL` configured for API rate limiting.
6. Set Inngest env vars in Railway:
   - `INNGEST_EVENT_KEY`
   - `INNGEST_SIGNING_KEY`
   - `INNGEST_ENV` (optional, for branch/env targeting)

## 4) Inngest Cloud

1. Create an Inngest app/environment.
2. In Inngest, configure your serve endpoint to:

`https://<your-api-domain>/api/inngest`

3. Copy keys from Inngest into API env vars:
   - Event key -> `INNGEST_EVENT_KEY`
   - Signing key -> `INNGEST_SIGNING_KEY`

## 5) Frontend on Vercel

1. Import repository in Vercel.
2. Set project root directory to `apps/web`.
3. Configure env vars from `apps/web/.env.example`.
4. Set `NEXT_PUBLIC_API_BASE_URL` to deployed API URL.
5. Deploy.

## 6) Local dev background jobs

In live mode, run Inngest dev server in a separate terminal:

```bash
npm run dev:inngest
```

## 7) Post-deploy checks

1. Sign in with Google.
2. Analyze a public YouTube URL.
3. Generate variants and confirm Inngest runs complete.
4. Finalize and download thumbnail from signed R2 URL.
