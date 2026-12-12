"""
NeuroGuard ML Service — Prediction Service

This module is a higher-level business-logic wrapper over the raw predictor.
It can be imported directly (for testing or CLI use) or called via the
FastAPI endpoints.

It is intentionally separate from api/predictor.py so that in future
phases the Node.js backend can call this via HTTP without any coupling
to FastAPI internals.
"""

from typing import Any, Dict

from api.predictor import predictor


class PredictionService:
    """
    Thin orchestration layer:
      1. Validate / sanitise input (additional checks beyond Pydantic)
      2. Delegate to predictor
      3. Return a clean, serialisable result dict
    """

    def run(self, features: Dict[str, Any]) -> Dict[str, Any]:
        """
        Execute a prediction.

        Parameters
        ----------
        features : dict
            Must contain the 10 model features (already validated by Pydantic
            before this is called in the normal API path).

        Returns
        -------
        dict — same shape as PredictResponse
        """
        if not predictor.is_loaded:
            raise RuntimeError(
                "Predictor is not initialised. "
                "Ensure the FastAPI lifespan has executed predictor.load()."
            )

        result = predictor.predict(features)
        return result

    def health(self) -> Dict[str, Any]:
        """Return a simple health dict."""
        return {
            "model_loaded": predictor.is_loaded,
            "model_version": predictor.model_version if predictor.is_loaded else "N/A",
        }

    def model_info(self) -> Dict[str, Any]:
        """Return model metadata."""
        return predictor.get_metadata()


# Module-level singleton
prediction_service = PredictionService()
