# Deploying AI LifeSync

The app has two deployable parts. The **frontend** goes to Vercel; the **backend**
(and database) must be hosted separately for API features to work.

## 1. Frontend → Vercel

The client is a Vite SPA in `client/` (config in `client/vercel.json`).

**Via the Vercel dashboard (recommended):**
1. Go to https://vercel.com/new and import the GitHub repo
   `nandanikoranga60-source/AI-LifeSync`.
2. Set **Root Directory** to `client`.
3. Framework preset: **Vite** (auto-detected). Build: `npm run build`, Output: `dist`.
4. Add an Environment Variable:
   - `VITE_API_BASE_URL` = the URL of your deployed backend, e.g.
     `https://ai-lifesync-api.onrender.com/api`
5. Deploy.

**Via CLI (local machine):**
```bash
npm i -g vercel
vercel login
cd client
vercel            # first deploy (set root when prompted)
vercel --prod     # production deploy
```

> Without `VITE_API_BASE_URL` pointing at a live backend, the marketing pages and
> UI render, but sign-in and the Wellness Age analysis (which call the API) will fail.

## 2. Backend → Render (or similar)

The Express API lives in `server/`. The repo ships a `render.yaml` blueprint, so the
easiest path is **New → Blueprint** in Render, which fills in the settings below
automatically. To do it by hand instead:
1. Create a new **Web Service** from the repo, Root Directory `server`.
2. Build: `npm install && npm run prisma:generate && npm run build`
3. Start: `npm run prisma:deploy && npm start` (applies migrations, then boots).
5. Environment variables (see `server/.env.example`): `DATABASE_URL`, `DIRECT_URL`
   (Supabase Postgres), `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `CLIENT_ORIGIN`
   (your Vercel URL), `NODE_ENV=production`.
6. Health check path: `/api/health` (liveness) or `/api/health/db` (DB readiness).

## 3. Database → Supabase
Create a Postgres project (Project Settings → Database → **Connection string**) and
copy the strings into the backend env:

- `DATABASE_URL` → **Session pooler** (`...pooler.supabase.com:5432`, IPv4). The
  username is `postgres.<project-ref>`. Append `?sslmode=require`.
- `DIRECT_URL` → used by Prisma migrations. The "Direct connection"
  (`db.<ref>.supabase.co:5432`) is **IPv6-only**; Render and most CI are IPv4-only,
  so it fails with `P1001 Can't reach database server`. **Fix:** set `DIRECT_URL`
  to the Session pooler URL too (session mode supports migrations).

If migrations fail with `P1000 Authentication failed`, the password is wrong or has
special characters — URL-encode them (`@` → `%40`, `#` → `%23`, etc.), or reset it
in Supabase → Settings → Database.

Then set the frontend's `VITE_API_BASE_URL` to the backend URL and redeploy.
