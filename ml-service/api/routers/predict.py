"""
NeuroGuard ML Service — POST /predict router
"""

import logging

from fastapi import APIRouter, HTTPException

from api.predictor import predictor
from api.schemas import PredictRequest, PredictResponse

logger = logging.getLogger(__name__)

router = APIRouter()


@router.post(
    "/predict",
    response_model=PredictResponse,
    summary="Stroke risk prediction",
    description=(
        "Submit 10 patient features and receive a binary stroke prediction, "
        "probability score, risk tier, and SHAP feature contributions. "
        "**This endpoint is internal — it is called by the Node.js backend, "
        "not directly by the frontend.**"
    ),
    tags=["Prediction"],
)
async def predict(request: PredictRequest) -> PredictResponse:
    """Run stroke risk prediction for a single patient record."""
    if not predictor.is_loaded:
        raise HTTPException(
            status_code=503,
            detail="ML model is not loaded. Service is starting up or encountered an error.",
        )

    try:
        result = predictor.predict(request.model_dump())
    except Exception as exc:
        logger.exception("Prediction failed for request: %s", request)
        raise HTTPException(
            status_code=500,
            detail=f"Prediction error: {exc}",
        ) from exc

    return PredictResponse(**result)
