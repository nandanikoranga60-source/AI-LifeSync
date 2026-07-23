# Deploying AI LifeSync

The app has two deployable parts. The **frontend** goes to Vercel; the **backend**
(and database) must be hosted separately for API features to work.

## 1. Frontend → Vercel

The client is a Vite SPA in `AI-LifeSync/client` (config in `client/vercel.json`).

**Via the Vercel dashboard (recommended):**
1. Go to https://vercel.com/new and import the GitHub repo
   `nandanikoranga60-source/healthcare-symptom-checker`.
2. Set **Root Directory** to `AI-LifeSync/client`.
3. Framework preset: **Vite** (auto-detected). Build: `npm run build`, Output: `dist`.
4. Add an Environment Variable:
   - `VITE_API_BASE_URL` = the URL of your deployed backend, e.g.
     `https://ai-lifesync-api.onrender.com/api`
5. Deploy.

**Via CLI (local machine):**
```bash
npm i -g vercel
vercel login
cd AI-LifeSync/client
vercel            # first deploy (set root when prompted)
vercel --prod     # production deploy
```

> Without `VITE_API_BASE_URL` pointing at a live backend, the marketing pages and
> UI render, but sign-in and the Wellness Age analysis (which call the API) will fail.

## 2. Backend → Render (or similar)

The Express API lives in `AI-LifeSync/server`.
1. Create a new **Web Service** from the repo, Root Directory `AI-LifeSync/server`.
2. Build: `npm install && npm run build && npm run prisma:generate`
3. Start: `npm start`
4. Environment variables (see `server/.env.example`): `DATABASE_URL`, `DIRECT_URL`
   (Supabase Postgres), `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `CLIENT_ORIGIN`
   (your Vercel URL).
5. After the DB is connected, run the migration once: `npm run prisma:migrate`.

## 3. Database → Supabase
Create a Postgres project, copy the pooled + direct connection strings into the
backend's `DATABASE_URL` / `DIRECT_URL`.

Then set the frontend's `VITE_API_BASE_URL` to the backend URL and redeploy.
