"""
NeuroGuard ML Service — GET /health router
"""

from fastapi import APIRouter

from api.predictor import predictor
from api.schemas import HealthResponse

router = APIRouter()


@router.get(
    "/health",
    response_model=HealthResponse,
    summary="Service health check",
    description=(
        "Returns the service liveness status and whether the ML model "
        "is loaded and ready to serve predictions."
    ),
    tags=["Health"],
)
async def health() -> HealthResponse:
    """Liveness + readiness check."""
    return HealthResponse(
        status="healthy" if predictor.is_loaded else "degraded",
        model_loaded=predictor.is_loaded,
        model_version=predictor.model_version if predictor.is_loaded else "N/A",
    )
