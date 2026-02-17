# Deployment Guide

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
- `apps/worker/.env` -> `CONVEX_URL`

## 2) Cloudflare R2

1. Create an R2 bucket (private).
2. Create API tokens (access + secret).
3. Configure in API and worker env:

- `R2_ENDPOINT`
- `R2_ACCESS_KEY_ID`
- `R2_SECRET_ACCESS_KEY`
- `R2_BUCKET_NAME`

## 3) API + Worker on Railway

1. Create one Railway service for API and one for Worker.
2. Point both services to this repository.
3. Set working directory:

- API: `apps/api`
- Worker: `apps/worker`

4. Add env vars from `apps/api/.env.example` and `apps/worker/.env.example`.
5. Add Redis in Railway and set `REDIS_URL` in both services.

## 4) Frontend on Vercel

1. Import repository in Vercel.
2. Set project root directory to `apps/web`.
3. Configure env vars from `apps/web/.env.example`.
4. Set `NEXT_PUBLIC_API_BASE_URL` to deployed Railway API URL.
5. Deploy.

## 5) Post-deploy checks

1. Sign in with Google.
2. Analyze a public YouTube URL.
3. Generate variants and confirm worker jobs complete.
4. Finalize and download thumbnail from signed R2 URL.
