# AI LifeSync — ML microservice

Python FastAPI service hosting the machine-learning features. The Node backend is its
only client (authenticated with `X-API-Key`).

## Responsibilities (built per module)

| Module | Endpoint | Model |
| --- | --- | --- |
| Wellness Age Estimator | `POST /wellness-age` | XGBoost / Random Forest regressor |
| Habit Failure Predictor | `POST /habit-failure` | Gradient-boosted classifier |
| AI Health Coach | `POST /coach` | Hugging Face LLM (hosted inference) |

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
├── models/artifacts/      serialized model files (gitignored)
├── data/                  raw / processed datasets (gitignored)
└── requirements.txt
```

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
