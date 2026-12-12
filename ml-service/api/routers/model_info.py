"""
NeuroGuard ML Service — GET /model-info router
"""

from fastapi import APIRouter, HTTPException

from api.predictor import predictor
from api.schemas import ModelInfoResponse

router = APIRouter()


@router.get(
    "/model-info",
    response_model=ModelInfoResponse,
    summary="Model metadata & 5-model comparison",
    description=(
        "Returns metadata about the active model plus the full 5-model comparison "
        "metrics and confusion matrices."
    ),
    tags=["Model"],
)
async def model_info() -> ModelInfoResponse:
    """Return active model metadata and comparison report."""
    if not predictor.is_loaded:
        raise HTTPException(
            status_code=503,
            detail="ML model is not loaded.",
        )

    meta = predictor.get_metadata()
    comparison = predictor.get_comparison()

    return ModelInfoResponse(
        model_name=meta.get("model_name", predictor.active_model),
        version=meta.get("version", "v1"),
        algorithm=meta.get("algorithm", "Unknown"),
        trained_at=meta.get("trained_at", "Unknown"),
        features=meta.get("features", []),
        metrics=meta.get("metrics", {}),
        risk_thresholds=meta.get(
            "risk_thresholds",
            {
                "lower": [0.0, 0.2],
                "moderate": [0.2, 0.5],
                "higher": [0.5, 1.0],
            },
        ),
        active_model=predictor.active_model,
        comparison=comparison,
    )
