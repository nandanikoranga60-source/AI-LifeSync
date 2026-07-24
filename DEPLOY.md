# Deploying AI LifeSync

The whole app deploys to **one Vercel project**. The React SPA is served as static
assets and the Express API runs as a **Vercel Serverless Function** under `/api`.
The database is **Supabase** Postgres. There is no separate backend host.

```
            ┌──────────────────────── Vercel project ────────────────────────┐
Browser ──▶ │  Static SPA (client/dist)      /api/*  ──▶  Serverless Function │ ──▶ Supabase
            │                                            (api/index.ts →       │      Postgres
            │                                             Express createApp)   │
            └────────────────────────────────────────────────────────────────┘
```

## 1. One-time: create the Supabase database

1. Create a Supabase project. Open **Project Settings → Database → Connection string**.
2. Grab two connection strings (username is `postgres.<project-ref>`):
   - **Transaction pooler** (port `6543`) → used as `DATABASE_URL`. Append
     `?pgbouncer=true&connection_limit=1&sslmode=require`. The `pgbouncer`/low
     connection limit keep serverless invocations from exhausting Postgres.
   - **Session pooler** (port `5432`) → used as `DIRECT_URL` (for migrations).
     Append `?sslmode=require`.
3. URL-encode special characters in the password (`@`→`%40`, `#`→`%23`, …).

## 2. Apply database migrations

Migrations are run from your machine (or CI) against Supabase — the serverless
build does **not** run them. From the repo root, with `server/.env` filled in:

```bash
npm run prisma:deploy   # applies server/prisma/migrations to Supabase
```

## 3. Deploy to Vercel

**Via the dashboard (recommended):**
1. Go to https://vercel.com/new and import the GitHub repo.
2. **Root Directory:** leave as the repository root (`./`) — *not* `client`.
   Vercel reads the root `vercel.json`.
3. Framework preset: **Other** (the root `vercel.json` defines the build). Confirm:
   - Build Command: `npm run vercel-build`
   - Output Directory: `client/dist`
   - Install Command: `npm install`
4. Add the Environment Variables from the table below (Production + Preview).
5. Deploy.

**Via CLI:**
```bash
npm i -g vercel
vercel        # from the repo ROOT; link the project
vercel --prod
```

### Environment variables (set in Vercel → Settings → Environment Variables)

| Variable | Required | Value |
| --- | --- | --- |
| `DATABASE_URL` | ✅ | Supabase Transaction pooler URL (port 6543, `pgbouncer=true&connection_limit=1`) |
| `DIRECT_URL` | ✅ | Supabase Session pooler URL (port 5432) |
| `JWT_ACCESS_SECRET` | ✅ | Random string ≥ 32 chars |
| `JWT_REFRESH_SECRET` | ✅ | Random string ≥ 32 chars |
| `NODE_ENV` | ✅ | `production` |
| `JWT_ACCESS_TTL` | ⛔ optional | defaults `15m` |
| `JWT_REFRESH_TTL` | ⛔ optional | defaults `7d` |
| `COOKIE_SAMESITE` | ⛔ optional | defaults `lax` (correct for the single-origin setup) |
| `CLIENT_ORIGIN` | ⛔ optional | only if you serve the SPA from a different origin |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | ⛔ optional | future Google OAuth |

The client needs no API URL: it calls the same-origin `/api` by default. Only set
`VITE_API_BASE_URL` if you intentionally point the SPA at a different origin.

## 4. Verify the deployment

```bash
curl https://<your-app>.vercel.app/api/health       # liveness → { status: "ok", ... }
curl https://<your-app>.vercel.app/api/health/db    # DB readiness → { status: "ok", ... }
```

Then open the site, sign up / log in, and run a Wellness Age or Biological Age
assessment.

## Notes

- **ML service (`ml/`)** is a future/offline Python component. It is not called by
  the API at runtime and is **not** deployed here. Run it locally only when working
  on the models (`uvicorn app.main:app --reload --port 8000`).
- **Prisma engine:** `server/prisma/schema.prisma` already targets
  `rhel-openssl-3.0.x` (Vercel's Linux runtime). `npm run vercel-build` runs
  `prisma generate` so the correct engine is bundled into the function.
