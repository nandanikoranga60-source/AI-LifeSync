# AI-LifeSync — Biological Age: AI Upgrade Analysis & Roadmap

> Repository-specific analysis of the Biological Age feature and a concrete plan to move
> from a rule-based scorer to a data-driven ("AI-powered") one. Written against the code as
> it exists on branch `migrate-to-vercel`.

---

## TL;DR (read this first)

1. **Your architecture is already ML-ready.** The `BiologicalAgeScorer` port
   ([ports.ts](server/src/domain/biological-age/ports.ts)) is the exact seam you'd swap a model into,
   and you already have a FastAPI ML scaffold in [ml/](ml/) plus a trained cardio model
   (`wellness_age.joblib`). The hard part is not the software — it's the *label*.

2. **"Biological age" has no ground-truth label.** No public dataset contains a column called
   "biological age", and therefore **no pretrained checkpoint exists** that maps your inputs →
   biological age. Anyone claiming otherwise is selling you a model trained on a *proxy* target
   (mortality risk, disease risk, or DNA-methylation age). So "use a pretrained model" is the
   wrong frame for this specific problem.

3. **The correct upgrade is a risk-to-age "aging clock"** trained on **NHANES** (public domain,
   mortality-linked) using **gradient-boosted trees (LightGBM/XGBoost)**, explained with
   **TreeSHAP**. Your own `wellness_age.joblib` pipeline already prototypes exactly this pattern
   (predict risk → isotonic age-risk curve → invert to an age). We productionize and generalize it.

4. **Do NOT replace everything with AI.** The projection engine, recommendation generator, and
   scenario simulator are *deterministic simulations built on top of* the point score. They should
   stay rule-based. AI replaces **one function**: the point-in-time `score(input)`.

5. **The gold standard, when you have blood biomarkers, is a published equation, not a model.**
   **Levine PhenoAge** and the **Klemera–Doubal Method (KDM)** are validated, deterministic
   biological-age formulas. If you ever collect a basic metabolic/CBC panel, you should *compute*
   PhenoAge, not train a model to approximate it.

---

## Phase 1 — Repository Analysis

### How Biological Age is calculated today

The flow is a clean hexagonal (ports & adapters) pipeline:

```
Client wizard (React)                    Server (Express, DDD)
─────────────────────                    ─────────────────────
AssessmentWizard.tsx                     POST /api/biological-age/project
  → useLiveProjection  ──local──▶ engine/scorer.ts (client mirror)   │
  → submit ─────────────HTTP──────────▶ biological-age.controller.ts │
                                          → validate (biologicalAgeSchema, Zod)
                                          → ProjectBiologicalAge.execute()
                                          → projectBiologicalAge(input, scorer)
                                               ├─ scorer.score()          ← RuleBasedBiologicalAgeScorer
                                               ├─ projectScenarios()       ← ProjectionEngine
                                               ├─ generateRecommendations()
                                               └─ buildInsights()
                                          → mapper → JSON
```

The point score is produced by
[RuleBasedBiologicalAgeScorer](server/src/domain/biological-age/RuleBasedBiologicalAgeScorer.ts):

- Each factor (BMI, sleep, activity, exercise, steps, water, diet, stress, screen time, sitting,
  occupation, smoking, alcohol, BP, glucose/diabetes, cholesterol, heart disease, family history)
  is passed through a hand-written function that returns a **signed `deltaYears`** — positive ages
  you, negative is protective.
- `biologicalAge = clamp(actualAge + Σ deltaYears, actualAge−15, actualAge+30)`.
- `healthScore = clamp(82 − netDelta·2, 5, 99)`.
- Factors are returned sorted by absolute impact so the UI (`ImpactBreakdown`, `RecommendationList`)
  can render "what raised / lowered your age".

The **projection engine** ([ProjectionEngine.ts](server/src/domain/biological-age/ProjectionEngine.ts))
does **not** re-derive biology — it treats `score()` as a black box and calls it **4× per request**
(the current profile + 3 transformed "what-if" profiles: current/improved/optimized), then applies an
exponential-recovery model `offset_s(t) = target_s + (offset₀ − target_s)·e^(−t/τ) + (pace_s−1)·t`
over horizons {0,5,10,20}.

The **client mirrors the whole engine** ([engine/scorer.ts](client/src/features/biological-age/engine/scorer.ts))
so [useLiveProjection](client/src/features/biological-age/hooks/useLiveProjection.ts) can update the
preview instantly while the user types — no round-trip.

**Note on the two features.** There are *two* age estimators in the repo:
`biological-age` (the target of this upgrade) and `wellness-age`
([WellnessAge.ts](server/src/domain/wellness/WellnessAge.ts)). Both are currently **rule-based TS**.
The `ml/` service has a **trained cardio model but it is not wired into production** — `EstimateWellnessAge`
still calls the TS domain function, and `ml/app/services/` contains no `wellness.py` yet. So the ML
scaffold is real but dormant.

### Data model

Prisma ([schema.prisma](server/prisma/schema.prisma)) has **only auth tables** (`User`,
`RefreshToken`, `PasswordResetToken`). **Assessments and results are never persisted.** This is fine
today but means you currently have **no way to collect your own labeled data** or show history.

### Limitations of the current rule-based engine

| # | Limitation | Consequence |
|---|-----------|-------------|
| 1 | **Weights are hand-picked, not fitted.** The header comment says so explicitly. | Numbers like "smoking = +8y" are plausible but not calibrated to any outcome. |
| 2 | **Purely additive, no interactions.** Smoking + hypertension + obesity is treated as a linear sum. | Real risk compounds multiplicatively; the engine under/over-counts combinations. |
| 3 | **Step-function cliffs.** BMI 24.9 → −1y, BMI 25.0 → +2y. | A 0.1 change flips 3 years. Discontinuities look arbitrary to users. |
| 4 | **No uncertainty / confidence.** Always a single crisp number. | Can't say "41 ± 3". Feels overconfident for self-reported data. |
| 5 | **No population grounding.** Not anchored to how a real cohort ages. | "Biological age 41" isn't calibrated against anyone. |
| 6 | **Duplicated logic** (client + server engines can drift). | Two sources of truth to keep in sync. |

### Where AI **should** replace logic

- **Only** the point-in-time `score(input) → { biologicalAge, netDelta, factors[] }`. That is the
  entire ML surface. Because the port is already the single dependency of everything downstream,
  replacing it upgrades the whole feature with zero API changes.

### Where AI should **NOT** replace logic

- **Projection engine** — a deterministic time-dynamics simulation; keep it. (An ML point-scorer
  plugs straight in, since it calls `score()` on hypothetical profiles.)
- **Recommendations & scenarios** — rule-based mapping from factors → advice; keep it, but feed it
  ML-derived SHAP contributions instead of hand-coded deltas.
- **Validation, mappers, controllers, auth** — unrelated to the model.
- **Clinical formulas where a validated equation exists** (PhenoAge/KDM) — use the equation, not a model.

---

## Phase 2 — Do you actually need AI?

**Short answer: yes, but a *specific* kind — and the rule engine should survive as a fallback.**

**Why AI helps here (honestly):**
- It **calibrates** the arbitrary weights against a real population and a real outcome (mortality /
  disease incidence), replacing "smoking = +8y" guesses with fitted effects.
- It **captures interactions** the additive model can't (e.g., high BP *and* diabetes *and* smoking).
- It gives **per-user confidence** and **population percentiles**.
- With **SHAP**, it still produces the exact `factors[]` breakdown your UI already renders — so you
  gain calibration *without losing explainability*.

**Why you should NOT go full black-box:**
- Your inputs are **mostly self-reported lifestyle** with a few clinical fields. The ceiling on
  accuracy is set by input quality, not model sophistication. A deep net won't beat gradient boosting here.
- A validated **deterministic equation (PhenoAge/KDM)** beats any bespoke model *when the right
  biomarkers are present*. Don't train a model to reproduce a published formula.
- Regulatory/ethical: a transparent additive fallback is valuable when the model is uncertain or
  inputs are missing.

**Verdict:** Hybrid. ML (gradient-boosted risk-to-age clock) becomes the default scorer; the rule
engine stays as the fallback for missing-data / low-confidence cases; PhenoAge is computed directly
if/when blood biomarkers are collected.

---

## Phase 3 — Dataset Analysis

The central constraint: **there is no "biological age" label anywhere.** Datasets are ranked by how
well they let you *construct* one from a validated proxy, using **features your app actually collects**.

### 1. NHANES (CDC) — ★ BEST

- **Features:** demographics, anthropometrics (BMI, waist), blood pressure, smoking/alcohol,
  physical activity, **and** lab panels (albumin, creatinine, glucose, HbA1c, CRP, CBC, lipids) —
  the exact inputs for **PhenoAge/KDM** — plus **linked mortality** (NDI) for survival targets.
- **Bio-age relevance:** Highest. It's the dataset the PhenoAge and KDM biological-age clocks were
  built/validated on; the `BioAge` R package computes all three clocks from it.
- **Sample size:** ~10k/2-year cycle, 1999–2023 → 100k+ pooled.
- **Strengths:** Public domain, **no application**, mortality-linked, nationally representative,
  overlaps your inputs, has the biomarkers to *upgrade* to a clinical clock later.
- **Weaknesses:** Cross-sectional (not longitudinal per person); lab work needed for the biomarker clocks.
- **License:** **Public domain (US Gov).** No barrier.
- **Suitability:** **Perfect.** Train your clock here.

### 2. `ml/data/cardio_train.csv` (Kaggle "Cardiovascular Disease", 70k) — ★ already in-repo

- **Features:** age, gender, height, weight (→BMI), ap_hi/ap_lo, cholesterol(1–3), gluc(1–3),
  smoke, alco, active, **cardio** (target). Maps almost 1:1 to your form.
- **Bio-age relevance:** Medium — cardiovascular risk only, no mortality, no biomarkers.
- **Sample size:** 70k (→~65k after your cleaning).
- **Strengths:** Already downloaded, already has a working training pipeline
  ([train_wellness.py](ml/app/pipelines/train_wellness.py)), fields match your inputs.
- **Weaknesses:** Single-disease proxy; examination-derived but noisy; ordinal cholesterol/glucose
  categories, not real labs.
- **License:** Kaggle open data (community dataset; treat as non-commercial/attribution — verify before commercial use).
- **Suitability:** **Good for v1** — you can ship a cardio-risk clock this week. Weaker ceiling than NHANES.

### 3. Framingham Heart Study — good but gated

- **Features:** classic CVD risk factors, longitudinal follow-up, hard outcomes.
- **Relevance:** Medium (CVD risk equations are public and well-validated).
- **Sample size:** ~4k (teaching subset ~4,240 on Kaggle).
- **Strengths:** Gold-standard cardiovascular epidemiology; risk *equations* are freely usable.
- **Weaknesses:** Small; full data needs **BioLINCC/dbGaP application**; CVD-only.
- **License:** Restricted (application) for full data; teaching subset open.
- **Suitability:** Use the **published equations** as a feature/sanity-check, not as your training set.

### 4. UK Biobank — highest quality, wrong fit for *this* project

- **Features:** 500k participants, deep phenotyping, genomics, imaging, biomarkers, mortality.
- **Relevance:** Very high scientifically.
- **Weaknesses:** **Requires a formal application, institutional approval, and access fees**;
  UK-only cohort (healthy-volunteer bias); months of lead time.
- **License:** Restricted, paid, application-gated.
- **Suitability:** **Not feasible** for an open web app upgrade now. Revisit only with an institution.

### 5. MIMIC-IV — wrong population

- ICU/critical-care EHR; requires **PhysioNet credentialing + CITI training**. Population is
  critically ill inpatients, irrelevant to a consumer wellness estimate.
- **Suitability:** **No.**

### 6. DNA-methylation "aging clock" datasets (GEO, e.g. Horvath/Hannum training sets)

- Require **methylation array data** you cannot collect from a web form.
- **Suitability:** **No** (informative background only).

**Ranking for your project:** **NHANES → cardio_train.csv (in-repo) → Framingham (equations) →**
UK Biobank (later, gated) → MIMIC / DNAm (not applicable).

---

## Phase 4 — "Pretrained model" recommendation (with an honest caveat)

**There is no pretrained neural checkpoint for "inputs → biological age."** HuggingFace / PyTorch Hub /
TF Hub host image/text/genomic models, not a lifestyle→bio-age regressor. So the deliverable here is
**the validated method + the artifact you train**, not a download. Ranked by what to actually use:

| Rank | "Model" | Source | License | Type | Input → Output | Trained on | Accuracy | Explainability | Integration |
|------|---------|--------|---------|------|----------------|-----------|----------|---------------|-------------|
| 1 | **Levine PhenoAge equation** | Levine 2018 (*Aging*); `BioAge` R pkg | Public method / MIT-ish code | Deterministic (Gompertz→age) | 9 blood biomarkers + age → PhenoAge (yrs) | NHANES III + NDI | Mortality C-index ≈ 0.84 | Total (closed-form) | Trivial (a formula) — **needs blood labs** |
| 2 | **KDM biological age** | Klemera–Doubal 2006; `BioAge` pkg | Public method | Deterministic regression | k biomarkers + age → BA | NHANES | Strong vs mortality | Total | Port the formula; needs biomarkers |
| 3 | **Your own GBM risk-to-age clock** (recommended to build) | This repo / NHANES | Yours | GBM classifier/survival → isotonic age map | Your form fields → BA + confidence | NHANES (or cardio_train v1) | ROC-AUC ~0.78–0.82 (cardio) / C-index ~0.80+ (mortality) | **TreeSHAP (exact)** | **Native** — drops into your port |
| 4 | `wellness_age.joblib` (already trained) | [ml/models/artifacts](ml/models/artifacts) | Yours | HistGradientBoostingClassifier | cardio fields → risk → age | cardio_train 70k | AUC from your run | TreeSHAP-able | Already serializable |
| 5 | XGBoost AFT / survival (DeepSurv only if deep) | xgboost / pysurvival | Apache-2.0 | Survival regression | features → risk/time | NHANES+NDI | C-index driven | SHAP | Moderate |

**Recommendation:** Build **#3** (a gradient-boosted risk-to-age clock on NHANES, generalizing your
existing `wellness_age.joblib` pattern) as the production model, and **compute #1 (PhenoAge)
directly** for users who provide blood-panel values. Skip the "download a pretrained net" idea — it
doesn't exist for this task and would be less accurate and less explainable than a well-fit GBM.

---

## Phase 5 — Which algorithm?

For **tabular, mixed-type, moderate-size, explainability-required** health data, gradient-boosted
decision trees dominate. Deep tabular models (TabNet/FT-Transformer/SAINT/TabTransformer) only pull
ahead with very large, high-signal datasets and cost you interpretability and ops complexity.

| Algorithm | Accuracy (tabular) | Interpretability | Robustness | Data need | Inference | Deploy complexity |
|-----------|-------------------|------------------|-----------|-----------|-----------|-------------------|
| Random Forest | Good | Medium (SHAP) | High | Low | Fast | Low |
| **XGBoost** | **Excellent** | **High (TreeSHAP)** | High | Low–med | **Very fast** | **Low** |
| **LightGBM** | **Excellent** | **High (TreeSHAP)** | High | Low–med | **Fastest** | **Low** |
| CatBoost | Excellent | High | High (cats) | Low–med | Fast | Low |
| TabNet | ≈ GBM (often worse) | Medium | Medium | **High** | Medium | Medium |
| FT-Transformer / SAINT / TabTransformer | ≈/> GBM at large N | Low | Medium | **Very high** | Slower | High |
| Neural net (MLP) | ≤ GBM | Low | Low–med | High | Fast | Medium |
| Cox PH | Good (linear) | **Total** | Med | Med | Fast | Low |
| DeepSurv | Good | Low | Med | High | Med | High |

**Recommend ONE: LightGBM** (with **XGBoost** as an interchangeable second — you already depend on
`xgboost`). For the *aging-clock* target specifically, use it as a **classifier of an adverse outcome
(mortality/disease) → isotonic risk-to-age mapping** (your existing pattern), or as an **XGBoost AFT
survival** model if you use NHANES mortality linkage. Pair with **TreeSHAP** for exact, fast,
per-feature attributions — this is what regenerates your `factors[]` breakdown.

---

## Phase 6 — Feature Engineering (medically meaningful additions)

You already collect most high-value lifestyle inputs. Highest-impact *additions*, ranked by
signal-per-effort and by whether they unlock PhenoAge:

**Tier 1 — unlock a clinical clock (blood panel; enables PhenoAge/KDM directly):**
- **HbA1c** (glycemic control — better than a single fasting glucose)
- **Albumin, creatinine, CRP, alkaline phosphatase, WBC, lymphocyte %, MCV, RDW** — the 9-marker
  PhenoAge set. Collecting these lets you *compute* biological age instead of estimating it.
- **Lipid panel** (HDL, LDL, triglycerides) — replace your ordinal `cholesterol` category.

**Tier 2 — strong wearable-derived signals:**
- **Resting heart rate**, **Heart-rate variability (HRV)**, **VO₂max estimate** — top-tier fitness/autonomic aging markers.

**Tier 3 — cheap, meaningful, form-friendly:**
- **Waist circumference / waist-to-height ratio** (better than BMI for cardiometabolic risk)
- **Medication use** (antihypertensives, statins, glucose-lowering) — context for BP/lipid/glucose
- **Diet quality specifics** (fruit/veg servings, ultra-processed frequency) to firm up your `dietQuality` enum
- **Fasting glucose as a number** (you already accept it) rather than only the diabetes category

Avoid vanity inputs with weak evidence at population scale (e.g., "supplements taken") — they add
noise without calibrated signal.

---

## Phase 7 — AI Architecture

Keep your current topology; add the model behind the existing port. **Critical constraint:** the
projection engine calls `score()` **4× per request** on hypothetical profiles, and the client runs a
*live* preview. Design for that.

```
┌────────────┐   POST /project    ┌──────────────────────────────┐   POST /score (batch)  ┌───────────────────┐
│  Client    │ ─────────────────▶ │  Node/Express (DDD)           │ ─────X-API-Key───────▶ │  FastAPI ml/       │
│  React     │  (debounced live   │  ProjectBiologicalAge         │   [current, improved,  │  LightGBM + SHAP   │
│  preview → │   preview via API  │   ├─ MlBiologicalAgeScorer ◀──┼── batches all 4 what-  │  loaded @ startup  │
│  API or    │   or local approx) │   │   (adapter, async)         │   if profiles in ONE   │  isotonic age map  │
│  local)    │                    │   ├─ ProjectionEngine (JS)     │   round-trip           │  → BA + SHAP +      │
└────────────┘                    │   └─ Recommendations (JS)     │ ◀──────────────────────┤     confidence     │
                                   │  Redis cache (hash→score)     │      scores[]          └───────────────────┘
                                   └──────────────┬───────────────┘                                  │
                                        Supabase Postgres (Prisma)                          MLflow registry / joblib
                                        + new Assessment/Result tables                      (versioned artifacts)
```

- **Frontend:** unchanged UI. Live preview switches from the local engine to a **debounced API call**
  (`useLiveProjection` already accepts an injectable `source`), OR keep a lightweight local rule-based
  *approximation* for instant feedback and reconcile with the server number on submit.
- **Backend (Node):** add an `MlBiologicalAgeScorer` adapter implementing `BiologicalAgeScorer`.
  **Make the port async** (`score(): Promise<...>` — or add a `scoreMany(inputs[])`), and have the
  projection engine request all 4 profiles in **one batched call** to avoid 4 network hops.
- **Inference service (FastAPI, `ml/`):** load model + isotonic curve + SHAP explainer **once at
  startup**; expose `POST /biological-age/score` taking a batch, returning `[{biologicalAge, netDelta,
  confidence, factors[] (from SHAP)}]`. Secured with your existing `X-API-Key`.
- **Feature engineering:** shared transform (BMI, ratios, encodings) in a single Python module so
  train and serve match exactly.
- **Caching:** Redis keyed by a hash of the input → score (assessments are idempotent). Optional but
  cheap latency win.
- **Model loading/versioning:** joblib artifact + **MLflow** registry; embed `model_version` in every
  response and persist it with the result.
- **Error handling / graceful degradation:** if the ML service is down/uncertain/inputs incomplete →
  **fall back to `RuleBasedBiologicalAgeScorer`** and flag `engine: "rule-based"` in the response.
- **Logging/monitoring:** structured request logs (you have `core/logger.ts`), latency + fallback-rate
  metrics, and **input/prediction drift** monitoring.

---

## Phase 8 — Explainability

Your UI *already* renders a per-factor breakdown, so explainability isn't optional — it's a hard
contract. **TreeSHAP** on the GBM regenerates it natively:

- **Why / which factors raised or lowered the age:** each feature's **SHAP value (in years)** maps
  directly onto your existing `FactorContribution.deltaYears`. Positive SHAP = aging, negative =
  protective. The `factors[]` array is produced from SHAP instead of hand-coded deltas.
- **Confidence score:** from prediction interval (quantile GBMs) or the isotonic curve's local slope;
  return `± years`.
- **Feature importance:** global mean-|SHAP| for a "what matters most" view.
- **Top recommendations:** rank factors by SHAP magnitude × modifiability (family history is high
  impact but non-modifiable → excluded from "actions", exactly as your rule engine already handles it).
- **Future projection:** unchanged — the projection engine consumes the SHAP-derived point score.

Deliverable per prediction:
```jsonc
{
  "biologicalAge": 41.2, "confidence": 3.1, "engine": "ml", "modelVersion": "clock-2026.07",
  "factors": [ { "key": "smoking", "deltaYears": 5.4, "impact": "aging", "shap": 5.4 }, ... ],
  "recommendations": [ ... ], "scenarios": [ ... ]
}
```

---

## Phase 9 — Production Stack

| Tool | Required? | Why for *this* project |
|------|-----------|------------------------|
| **FastAPI** | ✅ (have it) | Already scaffolded in `ml/`; hosts the model, `X-API-Key` auth present. |
| **LightGBM / XGBoost Booster** | ✅ | The model. XGBoost already in `requirements.txt`. |
| **SHAP** | ✅ | Generates the `factors[]` breakdown the UI needs. **Add to requirements.** |
| **joblib** | ✅ (have it) | Artifact serialization (already used for `wellness_age.joblib`). |
| **MLflow** | ✅ recommended | Model registry + versioning; embed version in responses. |
| **Redis** | ⚪ optional | Cache idempotent scores; smooths the 4×/request + live-preview load. |
| **Docker** | ✅ | Reproducible ML service deploy (Render/Fly/Railway support containers). |
| **Supabase Postgres** | ✅ (have it) | Add `Assessment`/`Result` tables to persist inputs, scores, model version → your future training data. |
| **Vercel** | ✅ (have it) | Client stays. |
| **Render / Fly.io** | ✅ | Host the FastAPI ML service (Vercel serverless is a poor fit for a model-loading Python process). |
| **Weights & Biases** | ⚪ optional | Nice for experiment tracking; MLflow alone is enough to start. |
| **ONNX Runtime / TorchScript** | ❌ skip | Unnecessary for tree models; joblib + native booster is faster to ship and already fast. |

---

## Phase 10 — Migration Plan (against this repo)

### Files to ADD
- `ml/app/services/biological_age.py` — load artifact, batch-score, SHAP, confidence, feature transform.
- `ml/app/api/routes/biological_age.py` — `POST /biological-age/score` (batch), `X-API-Key` guarded.
- `ml/app/schemas/biological_age.py` — pydantic request/response mirroring `BiologicalAgeInput`/`FactorContribution`.
- `ml/app/pipelines/train_biological_age.py` — NHANES loader + clean + GBM + isotonic curve + SHAP explainer, saved to `models/artifacts/biological_age.joblib` (generalizes `train_wellness.py`).
- `server/src/infrastructure/ml/HttpMlClient.ts` — typed `fetch` client for the FastAPI service.
- `server/src/infrastructure/ml/MlBiologicalAgeScorer.ts` — adapter implementing the (now async) `BiologicalAgeScorer`, with rule-based fallback.
- Prisma migration adding `Assessment` + `BiologicalAgeResult` tables.

### Files to MODIFY
- [ports.ts](server/src/domain/biological-age/ports.ts) — make `score` async and/or add `scoreMany(inputs[])`.
- [ProjectionEngine.ts](server/src/domain/biological-age/ProjectionEngine.ts) — await scores; **batch** the 4 profiles into one `scoreMany` call.
- [ProjectBiologicalAge.ts](server/src/application/biological-age/use-cases/ProjectBiologicalAge.ts) & [index.ts](server/src/domain/biological-age/index.ts) — thread async through `projectBiologicalAge`.
- [container.ts](server/src/container.ts) L97 — inject `MlBiologicalAgeScorer` (env-flagged; rule-based when `ML_ENABLED=false`).
- [biological-age.controller.ts](server/src/interfaces/http/controllers/biological-age.controller.ts) — already thin; just `await`.
- [config/env.ts](server/src/config/env.ts) & `server/.env.example` — add `ML_SERVICE_URL`, `ML_API_KEY`, `ML_ENABLED`.
- [useLiveProjection.ts](client/src/features/biological-age/hooks/useLiveProjection.ts) — swap the local `source` for a debounced API-backed source (or keep local as fast approximation).
- `ml/requirements.txt` — add `shap`, `lightgbm`, `mlflow`.

### Files to REMOVE / retire (later, once ML is trusted)
- Nothing immediately. Keep `RuleBasedBiologicalAgeScorer` as the **fallback** (don't delete).
- Eventually deduplicate the **client** engine ([engine/scorer.ts](client/src/features/biological-age/engine/scorer.ts)) once live preview is API-driven, to remove the two-sources-of-truth risk.

### Dependencies
- Python: `lightgbm`, `shap`, `mlflow` (xgboost/sklearn/joblib already present).
- Node: none new (native `fetch`); optional `ioredis` if you add caching.

### API changes
- **Contract stays the same** for the client (same request, same JSON shape) — you only **add**
  `confidence`, `engine`, and `modelVersion` fields. Backward compatible.

### Database changes
- Add `Assessment` (raw input JSON, userId, createdAt) and `BiologicalAgeResult`
  (biologicalAge, netDelta, confidence, factors JSON, modelVersion). This starts building *your own*
  labeled dataset and enables history/trends.

### Testing strategy
- **Python:** unit-test the feature transform (train==serve), golden-file test the model output on
  fixed inputs, assert `Σ SHAP + base == prediction`, validate isotonic monotonicity.
- **Node:** contract tests for `MlBiologicalAgeScorer` against a mocked ML service; **fallback test**
  (ML down → rule-based, response still valid). Reuse [verify-biological-age.ts](server/scripts/verify-biological-age.ts).
- **Parity/regression:** compare ML vs rule-based on a fixture cohort; watch for wild divergences.
- **Calibration:** on NHANES holdout, report ROC-AUC/C-index + calibration curve, not a fake "bio-age accuracy".

### Deployment strategy
1. Ship the FastAPI ML service to **Render/Fly** as a Docker container (model loaded at startup).
2. Keep `ML_ENABLED=false` in prod first; run **shadow mode** (compute ML score, log it, still serve
   rule-based) to compare distributions on real traffic.
3. Flip `ML_ENABLED=true` behind the flag; keep rule-based fallback wired.
4. Client (Vercel) and Node (Render) deploys are unchanged except env vars.

---

## FINAL REPORT

1. **Best dataset:** **NHANES** (public domain, mortality-linked, has both your lifestyle inputs and
   the biomarkers for a clinical clock). Ship-fast alternative already in repo: `cardio_train.csv` (70k).
2. **Best "pretrained model":** none exists for lifestyle→bio-age; use the **published PhenoAge/KDM
   equations** when blood biomarkers are available, and otherwise a **GBM risk-to-age clock you train**
   (generalizing your existing `wellness_age.joblib` pattern).
3. **Best algorithm:** **LightGBM** (XGBoost interchangeable), as a mortality/disease-risk model
   mapped to age via isotonic regression, explained with **TreeSHAP**.
4. **Best deployment:** Client on **Vercel**, Node API on **Render**, **FastAPI ML service in Docker
   on Render/Fly** (loaded once), Postgres on **Supabase**, feature-flagged with rule-based fallback +
   shadow-mode rollout.
5. **Best inference stack:** FastAPI + LightGBM/XGBoost booster + joblib + SHAP (+ optional Redis
   cache); **no ONNX/TorchScript needed** for trees.
6. **Best explainability:** **TreeSHAP** — per-feature SHAP values in years map 1:1 onto your existing
   `factors[]` breakdown; add a confidence interval from quantile models.
7. **Expected accuracy:** cardio-risk clock ROC-AUC ≈ **0.78–0.82**; NHANES mortality clock C-index
   ≈ **0.80+**; PhenoAge mortality C-index ≈ **0.84** (from the literature). There is **no honest
   single "biological-age accuracy"** number — report discrimination + calibration, not a made-up MAE.
8. **Limitations:** self-reported inputs cap accuracy; no per-person ground-truth label; cross-sectional
   NHANES; PhenoAge needs blood labs you don't yet collect; a risk-to-age clock is a *proxy*, not a
   measured biological age. Communicate uncertainty; keep the educational disclaimer.
9. **Future improvements:** collect blood biomarkers → switch to computed **PhenoAge**; add wearables
   (RHR/HRV/VO₂max); persist assessments to build your **own longitudinal labeled dataset**; add drift
   monitoring + periodic retraining; unify the duplicated client engine.
10. **Step-by-step roadmap:**
    1. Add `shap`/`lightgbm`/`mlflow` to `ml/`; write `train_biological_age.py` (cardio_train first, NHANES next).
    2. Build `ml/` service: `biological_age.py` service + route + schemas; return `{biologicalAge, netDelta, confidence, factors(SHAP)}` **in batches**.
    3. Make `BiologicalAgeScorer.score` async / add `scoreMany`; update projection engine to batch the 4 profiles.
    4. Add `MlBiologicalAgeScorer` + `HttpMlClient` with **rule-based fallback**; inject in `container.ts` behind `ML_ENABLED`.
    5. Add Prisma `Assessment`/`Result` tables; persist input + score + model version.
    6. Point client live-preview `source` at the API (debounced) or keep a local approximation.
    7. Deploy ML service (Docker/Render), run **shadow mode**, compare, then flip the flag.
    8. Iterate to NHANES; when biomarkers arrive, add the **PhenoAge** path.

*Everything above is scoped to your existing hexagonal architecture — the ML lands behind the
`BiologicalAgeScorer` port with no change to your API contract, projection engine, or UI structure.*
