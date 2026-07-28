# AI LifeSync — ML microservice

Python FastAPI service hosting the machine-learning features. The Node backend is its
only client (authenticated with `X-API-Key`).

## Responsibilities (built per module)

| Module | Endpoint | Model | Status |
| --- | --- | --- | --- |
| Biological Age / mortality risk | `POST /biological-age` | Random Forest + isotonic calibration | **built** |
| Wellness Age Estimator | `POST /wellness-age` | Gradient-boosted classifier | training pipeline only |
| Habit Failure Predictor | `POST /habit-failure` | Gradient-boosted classifier | planned |
| AI Health Coach | `POST /coach` | Hugging Face LLM (hosted inference) | planned |

## Biological Age module

Predicts **5-year all-cause mortality** from 21 routine demographic, vital and
biomarker inputs (NHANES linked to the National Death Index), then expresses that
risk as a biological age. All endpoints require `X-API-Key`.

```bash
# train (writes models/random_forest.pkl)
./.venv/Scripts/python.exe -m app.pipelines.train_random_forest

# use
curl -X POST http://127.0.0.1:8000/biological-age \
  -H "X-API-Key: $ML_API_KEY" -H "Content-Type: application/json" \
  -d '{"age":52,"sex":"male","bmi":23,"systolic_bp":112,"rdw_pct":12.4,"egfr":95}'
```

Only `age` and `sex` are required; any omitted biomarker is filled with the
training median by the imputer the model was fitted with, and the response lists
exactly which fields were imputed. `GET /biological-age/model-info` returns the
held-out metrics and the accepted input fields.

### Relationship to the Node biological-age module — two separate features

The app ships **two independent biological-age calculators**:

| | Lifestyle Biological Age | Lab-Based Biological Age |
| --- | --- | --- |
| Page | `/biological-age` | `/lab-biological-age` |
| API | `POST /api/biological-age/project` | `POST /api/lab-biological-age/estimate` |
| Engine | rule-based, in-process (Node) | this Random-Forest model |
| Inputs | sleep, exercise, diet, stress, smoking | blood biomarkers + clinical vitals |
| If this service is down | unaffected | returns 503, no fallback |

They share no code and neither falls back to the other. The Lab-Based feature
calls `POST /biological-age` here through its own client
(`server/src/infrastructure/ml/LabBiologicalAgeClient.ts`), gated by
`LAB_BIO_AGE_ENABLED` — **not** by `ML_ENABLED`.

The Node backend also has an older, unused ML seam expecting
`POST /biological-age/score` — a **batch** contract returning per-factor
`deltaYears`. **This service does not implement that endpoint, and
`ML_ENABLED` stays `false`.**

That is a deliberate choice, not an oversight. The two modules consume different
data: `BiologicalAgeInput` overlaps this model on roughly 5 of its 21 features
(age, sex, height/weight → BMI, systolic BP, fasting glucose). Everything else
the app collects is lifestyle data the model does not consume, and most of what
the model needs is bloodwork the app does not collect.

Wiring this model into that seam would actively degrade the product: the
projection engine scores hypothetical "improved" and "optimized" profiles that
differ *only* in lifestyle fields, so every scenario would return a near-identical
score and the what-if projections and recommendations would flatline. That is why
the model is exposed as its own feature instead.

Serving the Node seam properly would need a *second* model trained on lifestyle
features that actually map to `BiologicalAgeInput` — not this one.

Held-out performance (12,204 participants): **ROC-AUC 0.883**, PR-AUC 0.384,
Brier 0.050 against a 6.9% base rate. Predicted risk tracks observed risk closely
across deciles (top decile 0.390 predicted vs 0.383 observed), and the biological
age gap ranks mortality monotonically — from 0.4% observed 5-year mortality at
more than 10 years younger than chronological age, to 43.6% at more than 20 years
older.

### Two data hazards this pipeline is built around

* **`SEQN` is not unique** across survey cycles — it collides. Every merge uses
  `SEQN_new`, and the pipeline asserts uniqueness before joining.
* **Survey era leaks the outcome.** `SDDSRVYR` determines follow-up length
  (NHANES III has ~31 years and a 44% crude death rate; the newest cycle has ~3
  years and 2.5%), so anything encoding the era predicts death without carrying
  biological signal. The pipeline closes all three channels: a fixed 60-month
  horizon restricted to follow-up-complete eras (which flattens the event rate to
  5.5–7.7% everywhere), exclusion of era-partial biomarkers whose *missingness*
  fingerprints the cycle, and imputation without missingness indicators. Design
  columns (weights, PSU/strata, follow-up time, cause of death) are blocklisted
  and re-checked by an automated audit at train time.

Leakage control is verified rather than assumed: per-era held-out AUC spans just
0.841–0.900, and training only on older cycles still scores **0.879** on the two
newest held-out cycles — a model leaning on era artefacts would collapse there.

## Layout

```
ml/
├── app/
│   ├── main.py            FastAPI app + router registration
│   ├── core/              config, security (API key)
│   ├── api/routes/        HTTP endpoints
│   ├── schemas/           pydantic request/response models
│   ├── services/          inference services
│   └── pipelines/         training / preprocessing pipelines
├── tests/                 endpoint + leakage-guard tests
├── models/                serialized model files (gitignored)
├── data/                  raw / processed datasets (gitignored)
└── requirements.txt
```

## Test

```bash
./.venv/Scripts/python.exe -m pytest tests -q
```

Tests that need `models/random_forest.pkl` skip automatically when it has not
been trained yet.

## Run

```bash
python -m venv .venv
source .venv/Scripts/activate      # Windows Git Bash;  .venv\Scripts\activate on cmd
pip install -r requirements.txt
cp .env.example .env
uvicorn app.main:app --reload --port 8000
```

Open http://127.0.0.1:8000/docs for the interactive API.

## ML pipeline (per model)

1. **Dataset** — sourced from Hugging Face `datasets` / public health datasets.
2. **Preprocessing** — cleaning, imputation, encoding, scaling.
3. **Feature engineering** — BMI, activity index, sleep-debt, etc.
4. **Training** — XGBoost / RandomForest with cross-validation.
5. **Evaluation** — MAE/RMSE (regression), ROC-AUC/F1 (classification).
6. **Serialization** — `joblib` artifact into `models/artifacts/`.
7. **Inference** — loaded once at startup, served via FastAPI.
