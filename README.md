# AI LifeSync — Personalized Preventive Health Coach

> **Predict. Personalize. Prevent.**

A production-grade, AI-powered preventive health platform. AI LifeSync estimates a
lifestyle **Wellness Age**, analyzes nutrition, generates personalized diet & habit plans,
detects nutrient deficiencies, predicts habit failure, and coaches users in plain English.

> **Not medical advice.** AI LifeSync is an educational wellness tool. It does not diagnose,
> treat, or replace professional medical care.

---

## Monorepo layout

```
AI-LifeSync/
├── client/     React + TypeScript + Vite + Tailwind (SPA)
├── server/     Node + Express + TypeScript (clean architecture) + Prisma
├── ml/         Python ML microservice (FastAPI, XGBoost/RandomForest, Hugging Face)
├── package.json    npm workspaces root
└── .env.example    environment reference
```

Frontend and backend are npm **workspaces**. The `ml/` service is a standalone Python
app kept for future model work — it is **not** called by the API at runtime and is not
part of the deployment. The Wellness Age and Biological Age results are computed by
transparent, rule-based TypeScript engines in `server/`.

### System architecture

```
┌────────────┐      HTTPS/JSON      ┌──────────────────────────┐      HTTP       ┌───────────────┐
│  client    │  ───────────────▶   │  server (Express API)     │  ──────────▶   │  ml (FastAPI) │
│  React SPA │  ◀───────────────   │  clean architecture       │  ◀──────────   │  XGBoost / HF │
└────────────┘                     │  Prisma ORM               │                └───────────────┘
                                   └────────────┬──────────────┘
                                                │ SQL
                                        ┌───────▼────────┐
                                        │  PostgreSQL    │
                                        │  (Supabase)    │
                                        └────────────────┘
```

### Backend clean-architecture layers (`server/src`)

| Layer | Folder | Responsibility |
| --- | --- | --- |
| Domain | `domain/` | Entities, value objects, repository *interfaces* — no framework code |
| Application | `application/` | Use cases, DTOs, orchestration — depends only on domain |
| Infrastructure | `infrastructure/` | Prisma repositories, ML/HTTP clients, JWT, hashing |
| Interface | `interfaces/http/` | Express controllers, routes, middleware, validation |
| Core / Config | `core/`, `config/` | Errors, logger, env parsing, DI container |

Dependencies point **inward**: interface → application → domain. Infrastructure implements
domain interfaces and is wired at the composition root (`src/container.ts`).

---

## Getting started

```bash
# from AI-LifeSync/
npm install                 # installs client + server workspaces

cp .env.example server/.env # then fill in DATABASE_URL, secrets
cp .env.example client/.env

npm run prisma:generate     # generate Prisma client
npm run dev                 # client (5173) + server (4000) together
```

ML service:

```bash
cd ml
python -m venv .venv && source .venv/Scripts/activate   # Windows Git Bash
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

## Scripts (root)

| Script | Effect |
| --- | --- |
| `npm run dev` | Run client + server in parallel |
| `npm run build` | Build server then client |
| `npm run typecheck` | Type-check both workspaces |
| `npm run lint` | Lint both workspaces |
| `npm run prisma:generate` | Generate Prisma client |
| `npm run prisma:migrate` | Run a dev migration |

---

## Build roadmap (module by module)

Each module is built to compile cleanly before the next begins.

- [x] **Module 0 — Project structure & tooling**
- [x] **Module 1 — Authentication** (signup, login, forgot/reset password, JWT access + rotating refresh, `/me`)
- [ ] **Module 2 — Health Profile**
- [x] **Module 3 — Wellness Age Estimator** (transparent explainable model; `/wellness-age` page + `POST /api/wellness-age/estimate`)
- [ ] **Module 4 — Nutrition Analyzer**
- [ ] **Module 5 — AI Diet Planner**
- [ ] **Module 6 — Personalized Habit Generator**
- [ ] **Module 7 — Nutrient Deficiency Detection**
- [ ] **Module 8 — Habit Failure Predictor** (ML)
- [ ] **Module 9 — AI Health Coach** (Hugging Face LLM)
- [ ] **Module 10 — Dashboard**

## API — Authentication (Module 1)

Base path `/api/auth`. Access tokens are short-lived JWTs (Bearer header); the
refresh token is an opaque, rotating secret stored as an httpOnly cookie
(`ls_refresh`, path `/api/auth`).

| Method & path | Auth | Body | Purpose |
| --- | --- | --- | --- |
| `POST /auth/register` | — | `{ name, email, password }` | Create account, return session |
| `POST /auth/login` | — | `{ email, password }` | Authenticate, return session |
| `POST /auth/refresh` | cookie | — | Rotate refresh token, new access token |
| `POST /auth/logout` | cookie | — | Revoke refresh token |
| `POST /auth/forgot-password` | — | `{ email }` | Issue reset token (emailed in prod) |
| `POST /auth/reset-password` | — | `{ token, password }` | Set new password, revoke sessions |
| `GET  /auth/me` | Bearer | — | Current user profile |

Security properties (all covered by `npm run verify:auth`): passwords hashed with
bcrypt; refresh tokens hashed (SHA-256) at rest and rotated on every use with
reuse detection; reset tokens single-use with expiry; `forgot-password` never
reveals whether an email is registered.

### Verifying auth end-to-end

`server/` ships an end-to-end harness that boots the real app against your
Supabase database (read from `server/.env`) and drives every route. It creates a
single test user and deletes it before and after the run, so it is repeatable and
leaves no residue:

```bash
npm run verify:auth --workspace server   # 30 checks against Supabase
```

## API — Wellness Age (Module 3)

Stateless public calculator — no auth, no DB.

| Method & path | Body | Returns |
| --- | --- | --- |
| `POST /wellness-age/estimate` | lifestyle inputs (age, height, weight, sleep, activity, water, diet, stress, smoking, alcohol; optional BP + glucose) | `{ actualAge, wellnessAge, yearsDelta, bmi, healthScore, factors[], summary }` |

The estimate is a **transparent, explainable model** (`server/src/domain/wellness/WellnessAge.ts`):
each lifestyle factor contributes a signed number of years, so every result is
explained factor by factor. It is an educational lifestyle estimate — **not** a
clinical biological age. The `EstimateWellnessAge` use case is the seam where a
Python XGBoost/RandomForest model (in `ml/`) can later be swapped in.

```bash
npm run verify:wellness --workspace server   # 14 checks (domain + HTTP)
```

## Deployment targets

Everything ships to a **single Vercel project**: the SPA as static assets and the
Express API as a Vercel Serverless Function under `/api`. See [DEPLOY.md](./DEPLOY.md).

| Piece | Host |
| --- | --- |
| Frontend (SPA) | Vercel (static) |
| Backend (API) | Vercel Serverless Functions (`api/index.ts` → Express `createApp`) |
| Database | Supabase PostgreSQL |
| ML service (`ml/`) | Not deployed — future/offline component, not called at runtime |
