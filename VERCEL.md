# Deploying AI LifeSync to Vercel (two projects)

This deploys the app as **two separate Vercel projects** from this one repo:

| Project            | Root directory | What it is                          |
| ------------------ | -------------- | ----------------------------------- |
| `ai-lifesync-web`  | `client`       | React + Vite static frontend        |
| `ai-lifesync-api`  | `server`       | Express API as a serverless function |

The Python ML service (`ml/`) is **not** deployed here — see "ML service" at the bottom.

Both projects point at the **same Git repo** but use different **Root Directory** settings.
The repo is already configured for this:

- `server/api/index.ts` — exports the Express app as a Vercel serverless function.
- `server/vercel.json` — runs `prisma generate` at build and rewrites every request to the function.
- `client/vercel.json` — Vite build + SPA fallback routing.
- Prisma `binaryTargets` includes `rhel-openssl-3.0.x` for Vercel's Linux runtime.
- The refresh cookie switches to `SameSite=None; Secure` via `COOKIE_SAMESITE=none` so
  auth works across the two domains.

---

## Prerequisites

1. A Vercel account (https://vercel.com — free "Hobby" plan is fine).
2. This repo pushed to GitHub/GitLab/Bitbucket (for the dashboard flow), **or** the
   Vercel CLI installed for the terminal flow.

---

## Option A — Vercel CLI (fastest)

Run these in **this** Claude Code session by prefixing with `!` so the interactive
browser login lands here. Install the CLI once:

```
! npm i -g vercel
! vercel login
```

### 1. Deploy the API first (the frontend needs its URL)

```
! cd server && vercel --prod
```

When prompted:
- **Set up and deploy?** → yes
- **Scope** → your account
- **Link to existing project?** → no
- **Project name** → `ai-lifesync-api`
- **In which directory is your code located?** → `./` (you are already in `server`)
- Accept the auto-detected build settings.

Then add the API's environment variables (see the table below), e.g.:

```
! cd server && vercel env add DATABASE_URL production
! cd server && vercel env add DIRECT_URL production
! cd server && vercel env add JWT_ACCESS_SECRET production
! cd server && vercel env add JWT_REFRESH_SECRET production
! cd server && vercel env add COOKIE_SAMESITE production   # value: none
! cd server && vercel env add NODE_ENV production           # value: production
```

Re-deploy so the env vars take effect, and note the URL it prints (e.g.
`https://ai-lifesync-api.vercel.app`):

```
! cd server && vercel --prod
```

Quick check:

```
! curl https://ai-lifesync-api.vercel.app/api/health
```

### 2. Deploy the frontend

```
! cd client && vercel --prod
```

- **Project name** → `ai-lifesync-web`
- Add its one env var, pointing at the API URL from step 1 **with `/api` on the end**:

```
! cd client && vercel env add VITE_API_BASE_URL production
#   value: https://ai-lifesync-api.vercel.app/api
! cd client && vercel --prod
```

Note the frontend URL it prints (e.g. `https://ai-lifesync-web.vercel.app`).

### 3. Close the CORS loop

The API must allow the frontend origin. Set `CLIENT_ORIGIN` on the API to the frontend
URL (no trailing slash) and redeploy the API:

```
! cd server && vercel env add CLIENT_ORIGIN production
#   value: https://ai-lifesync-web.vercel.app
! cd server && vercel --prod
```

**Done.** Your working link is the frontend URL: `https://ai-lifesync-web.vercel.app`

---

## Option B — Vercel dashboard (Git import)

1. Push this repo to GitHub.
2. **New Project → Import** the repo. Create it **twice**, once per project:

   **API project**
   - Root Directory: `server`
   - Framework Preset: **Other**
   - Build & install commands: leave as detected (Vercel reads `server/vercel.json`).
   - Add the API env vars from the table below → Deploy.
   - Copy the deployment URL.

   **Web project**
   - Root Directory: `client`
   - Framework Preset: **Vite** (auto-detected).
   - Add `VITE_API_BASE_URL = https://<your-api>.vercel.app/api` → Deploy.
   - Copy the deployment URL.

3. Back in the **API project → Settings → Environment Variables**, set
   `CLIENT_ORIGIN = https://<your-web>.vercel.app` and **Redeploy** the API.

The frontend URL is your working link.

---

## Environment variables

### API project (`server`)

| Key                  | Value                                                            |
| -------------------- | --------------------------------------------------------------- |
| `NODE_ENV`           | `production`                                                    |
| `DATABASE_URL`       | Supabase **transaction pooler** URL (port 6543, `pgbouncer=true&connection_limit=1`) |
| `DIRECT_URL`         | Supabase **session pooler** URL (port 5432)                     |
| `JWT_ACCESS_SECRET`  | a long random string (generate below)                          |
| `JWT_REFRESH_SECRET` | a different long random string                                  |
| `COOKIE_SAMESITE`    | `none`  ← required for the two-domain split                     |
| `CLIENT_ORIGIN`      | the frontend URL, e.g. `https://ai-lifesync-web.vercel.app`     |

The Supabase values are the same ones already in your local `server/.env`.
Generate fresh production JWT secrets with:

```
! node -e "const c=require('crypto');console.log('ACCESS',c.randomBytes(48).toString('base64url'));console.log('REFRESH',c.randomBytes(48).toString('base64url'))"
```

### Web project (`client`)

| Key                  | Value                                              |
| -------------------- | -------------------------------------------------- |
| `VITE_API_BASE_URL`  | `https://<your-api>.vercel.app/api`                |

---

## Database migrations

Vercel builds don't run `prisma migrate deploy`. Your Supabase database is **already
migrated** (the `0_init` migration is applied). When you add future migrations, apply
them from your machine before deploying:

```
! cd server && npm run prisma:deploy
```

---

## Verifying it works

- `https://<your-api>.vercel.app/api/health` → JSON health response.
- Open the frontend URL, register an account, refresh the page — you should stay signed
  in. If you get logged out after ~15 minutes or on refresh, double-check
  `COOKIE_SAMESITE=none` on the API and `VITE_API_BASE_URL` on the web project.

### Note on cross-domain cookies

Because the two projects live on different `*.vercel.app` subdomains, the refresh-token
cookie is a **third-party cookie**. It works with `SameSite=None; Secure` in current
Chrome/Edge/Firefox, but browsers with third-party cookies fully blocked (Safari, or
Chrome once you enable the block) may drop it. For a rock-solid production setup, put
both projects on a **custom domain you own** — `app.example.com` (web) and
`api.example.com` (API) — and set the cookie domain to `.example.com`. That makes the
cookie first-party. (This can't be done on shared `*.vercel.app` domains.)

---

## ML service

`ml/` (Python/FastAPI + model artifacts) is not deployed to Vercel — model files and
cold-start/size limits make Vercel a poor fit. Keep it on Render (or Railway/Fly), then
set `ML_SERVICE_URL` and `ML_SERVICE_API_KEY` on the API project to point at it.
