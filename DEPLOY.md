# Deploying AI LifeSync

The SPA and the Express API deploy to **one Vercel project**: the React app is
served as static assets and the API runs as a **Vercel Serverless Function** under
`/api`. The database is **Supabase** Postgres.

One piece does **not** live on Vercel. The Lab-Based Biological Age page
(`/lab-biological-age`) is served by the Python/scikit-learn model in `ml/`, and
Vercel's Node runtime cannot run it. It deploys separately to **Render** (see
`render.yaml`), and the API reaches it over HTTP via `ML_SERVICE_URL`.

```
            ┌──────────────────────── Vercel project ────────────────────────┐
Browser ──▶ │  Static SPA (client/dist)      /api/*  ──▶  Serverless Function │ ──▶ Supabase
            │                                            (api/index.ts →       │      Postgres
            │                                             Express createApp)   │
            └───────────────────────────────────┬────────────────────────────┘
                                                │ ML_SERVICE_URL + ML_API_KEY
                                                ▼
                                   ┌──────────────────────────┐
                                   │  Render: FastAPI (ml/)    │
                                   │  POST /biological-age     │
                                   └──────────────────────────┘
```

Skip the Render step and the rest of the app still works — only
`/lab-biological-age` is affected, and it reports the model as unavailable rather
than falling back to a different calculation.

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

## 4. Deploy the ML service to Render

Required only for `/lab-biological-age`. The trained model
(`ml/models/random_forest.pkl`, ~14 MB) is committed to Git, so Render serves it
without needing the training data.

1. Go to https://dashboard.render.com → **New → Blueprint** and pick this repo.
   Render reads `render.yaml` and creates the `ai-lifesync-ml` service.
   (Creating the service by hand instead ignores `render.yaml` — you would have to
   set Root Directory `ml`, build `pip install -r requirements.txt`, and start
   `python -m uvicorn app.main:app --host 0.0.0.0 --port $PORT` yourself.)
2. When prompted for `ML_API_KEY`, paste a long random string and **keep it** —
   the same value goes into Vercel in step 5.
3. Wait for the first deploy, then confirm the model loaded:

```bash
curl https://<your-ml-service>.onrender.com/health
# → { "status": "ok", ..., "biological_age_model_loaded": true }
```

`biological_age_model_loaded: false` means the pickle did not ship — check that
`ml/models/random_forest.pkl` is committed (`git ls-files ml/models`).

### Free-tier cold starts

`render.yaml` specifies `plan: free`, which **spins the service down after ~15
minutes idle and takes 30–60s to wake**. The API gives up after
`LAB_BIO_AGE_TIMEOUT_MS` (10s, two attempts), and Vercel caps the whole function
at 30s — so raising the timeout cannot cover a 60s wake-up. The first visit after
an idle period will fail, and the page shows "Try again", which then succeeds.

To avoid it, pick one:
- **Upgrade Render to `starter`** (~$7/mo) — set `plan: starter` in `render.yaml`.
  The only complete fix.
- **Keep it warm for free** — ping `/health` every 10 minutes from any cron
  service (e.g. cron-job.org). `/health` needs no API key.

## 5. Point Vercel at the ML service

In Vercel → Settings → Environment Variables, add:

| Variable | Value |
| --- | --- |
| `ML_SERVICE_URL` | `https://<your-ml-service>.onrender.com` (no trailing slash) |
| `ML_API_KEY` | the exact string you gave Render in step 4 |

Redeploy for the change to take effect. Leave `ML_ENABLED` unset/`false` — it gates
a *different*, unused seam and is not needed for this feature.

If `ML_API_KEY` is missing, the API logs the reason at startup and disables only
this feature; auth and the other calculators keep working.

## 6. Verify the deployment

```bash
curl https://<your-app>.vercel.app/api/health       # liveness → { status: "ok", ... }
curl https://<your-app>.vercel.app/api/health/db    # DB readiness → { status: "ok", ... }
curl https://<your-app>.vercel.app/api/health/ml    # model service → { status: "ok", ... }

# End-to-end: the exact call /lab-biological-age makes
curl -X POST https://<your-app>.vercel.app/api/lab-biological-age/estimate \
  -H 'Content-Type: application/json' \
  -d '{"age":45,"sex":"male","bmi":27.2,"hba1cPct":5.8}'
# → { "data": { "biologicalAge": 49.9, "ageDelta": 4.9, "band": "older", ... } }
```

`/api/health/ml` reporting `disabled` means `ML_API_KEY` is not set in Vercel;
`unavailable` means the key is set but Render is unreachable or asleep.

Then open the site, sign up / log in, and run a Wellness Age or Biological Age
assessment.

## Notes

- **Two independent biological-age features.** `/biological-age` is a rule-based
  lifestyle projection computed in-process — it needs no ML service. Only
  `/lab-biological-age` calls Render. Their endpoints
  (`/api/biological-age/project` vs `/api/lab-biological-age/estimate`) are not
  interchangeable.
- **Prisma engine:** `server/prisma/schema.prisma` already targets
  `rhel-openssl-3.0.x` (Vercel's Linux runtime). `npm run vercel-build` runs
  `prisma generate` so the correct engine is bundled into the function.
