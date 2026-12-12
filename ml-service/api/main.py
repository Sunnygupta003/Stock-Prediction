"""
NeuroGuard ML Service — FastAPI Application Entry Point

Start the service:
    uvicorn api.main:app --host 0.0.0.0 --port 8000 --reload

Endpoints:
    POST /predict        — stroke risk prediction + SHAP
    GET  /health         — liveness + readiness probe
    GET  /model-info     — model metadata
    GET  /docs           — Swagger UI (auto-generated)
    GET  /redoc          — ReDoc UI (auto-generated)
"""

import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from api.predictor import predictor
from api.routers import health, model_info, predict

# ---------------------------------------------------------------------------
# Logging
# ---------------------------------------------------------------------------

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s | %(levelname)-8s | %(name)s | %(message)s",
    datefmt="%Y-%m-%dT%H:%M:%S",
)
logger = logging.getLogger(__name__)

# ---------------------------------------------------------------------------
# Lifespan — load model once on startup
# ---------------------------------------------------------------------------


@asynccontextmanager
async def lifespan(app: FastAPI):
    """FastAPI lifespan handler: load model on startup, clean up on shutdown."""
    logger.info("=== NeuroGuard ML Service starting up ===")
    try:
        predictor.load()
        logger.info("Model loaded successfully — service is ready.")
    except FileNotFoundError as exc:
        logger.error(
            "CRITICAL: %s\n"
            "The service will start but all prediction requests will fail "
            "until the model is trained (run ml-service/training/02_train.py).",
            exc,
        )
    except Exception as exc:
        logger.exception("Unexpected error loading model: %s", exc)

    yield

    logger.info("=== NeuroGuard ML Service shutting down ===")


# ---------------------------------------------------------------------------
# App
# ---------------------------------------------------------------------------

app = FastAPI(
    title="NeuroGuard ML Service",
    description=(
        "Internal FastAPI service that serves the trained stroke-risk prediction "
        "model. Called by the Node.js backend; not directly exposed to the "
        "browser frontend.\n\n"
        "**Disclaimer**: This is an academic prototype. Predictions are produced "
        "by a machine-learning model trained on a public dataset and are NOT "
        "medical advice. Always consult a qualified healthcare professional."
    ),
    version="1.0.0",
    contact={
        "name": "NeuroGuard Project",
    },
    license_info={
        "name": "Academic / Research use only",
    },
    lifespan=lifespan,
)

# ---------------------------------------------------------------------------
# CORS — allow Node.js backend on localhost
# ---------------------------------------------------------------------------

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3001",   # Node.js backend (production call)
        "http://localhost:3000",   # React dev server (if calling ML directly during dev)
        "http://127.0.0.1:3001",
        "http://127.0.0.1:3000",
    ],
    allow_credentials=True,
    allow_methods=["GET", "POST"],
    allow_headers=["*"],
)

# ---------------------------------------------------------------------------
# Routers
# ---------------------------------------------------------------------------

app.include_router(predict.router)
app.include_router(health.router)
app.include_router(model_info.router)


# ---------------------------------------------------------------------------
# Root redirect — convenience
# ---------------------------------------------------------------------------


@app.get("/", include_in_schema=False)
async def root():
    return {
        "service": "NeuroGuard ML Service",
        "version": "1.0.0",
        "docs": "/docs",
        "health": "/health",
        "model_info": "/model-info",
        "predict": "POST /predict",
    }
