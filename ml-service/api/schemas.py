"""
NeuroGuard ML Service — Pydantic Schemas

Input and output schemas for the FastAPI prediction service.
These are strictly validated; any unknown or out-of-range values
are rejected before the model is touched.
"""

from typing import Any, Dict, Literal, Optional
from pydantic import BaseModel, Field, field_validator, model_validator


# ---------------------------------------------------------------------------
# Allowed categorical values (mirrors the training dataset)
# ---------------------------------------------------------------------------

GENDER_VALUES = {"Male", "Female", "Other"}
EVER_MARRIED_VALUES = {"Yes", "No"}
WORK_TYPE_VALUES = {"Private", "Self-employed", "Govt_job", "children", "Never_worked"}
RESIDENCE_TYPE_VALUES = {"Urban", "Rural"}
SMOKING_STATUS_VALUES = {"formerly smoked", "never smoked", "smokes", "Unknown"}

RISK_CATEGORY = Literal[
    "Lower Predicted Risk",
    "Moderate Predicted Risk",
    "Higher Predicted Risk",
]

MODEL_CHOICE = Literal[
    "logistic_regression",
    "random_forest",
    "xgboost",
    "svm",
    "lightgbm",
]


# ---------------------------------------------------------------------------
# Request schema
# ---------------------------------------------------------------------------

class PredictRequest(BaseModel):
    """10-feature input required by the stroke prediction model."""

    gender: str = Field(..., description="Male | Female | Other")
    age: float = Field(..., ge=1, le=120, description="Age in years (1–120)")
    hypertension: int = Field(..., ge=0, le=1, description="0 = No, 1 = Yes")
    heart_disease: int = Field(..., ge=0, le=1, description="0 = No, 1 = Yes")
    ever_married: str = Field(..., description="Yes | No")
    work_type: str = Field(
        ...,
        description="Private | Self-employed | Govt_job | children | Never_worked",
    )
    Residence_type: str = Field(..., description="Urban | Rural")
    avg_glucose_level: float = Field(
        ..., ge=50, le=500, description="Average glucose level (50–500 mg/dL)"
    )
    bmi: float = Field(..., ge=10, le=80, description="Body Mass Index (10–80)")
    smoking_status: str = Field(
        ...,
        description="formerly smoked | never smoked | smokes | Unknown",
    )
    model: Optional[MODEL_CHOICE] = Field(
        default=None,
        description="Optional model selector (logistic_regression | random_forest | xgboost | svm | lightgbm). Defaults to active model.",
    )

    @model_validator(mode="before")
    @classmethod
    def normalize_keys(cls, data: Any) -> Any:
        if isinstance(data, dict):
            if "residence_type" in data and "Residence_type" not in data:
                data["Residence_type"] = data["residence_type"]
        return data

    @field_validator("gender")
    @classmethod
    def validate_gender(cls, v: str) -> str:
        if v not in GENDER_VALUES:
            raise ValueError(f"gender must be one of {sorted(GENDER_VALUES)}")
        return v

    @field_validator("ever_married")
    @classmethod
    def validate_ever_married(cls, v: str) -> str:
        if v not in EVER_MARRIED_VALUES:
            raise ValueError(f"ever_married must be one of {sorted(EVER_MARRIED_VALUES)}")
        return v

    @field_validator("work_type")
    @classmethod
    def validate_work_type(cls, v: str) -> str:
        if v not in WORK_TYPE_VALUES:
            raise ValueError(f"work_type must be one of {sorted(WORK_TYPE_VALUES)}")
        return v

    @field_validator("Residence_type")
    @classmethod
    def validate_residence_type(cls, v: str) -> str:
        if v not in RESIDENCE_TYPE_VALUES:
            raise ValueError(f"Residence_type must be one of {sorted(RESIDENCE_TYPE_VALUES)}")
        return v

    @field_validator("smoking_status")
    @classmethod
    def validate_smoking_status(cls, v: str) -> str:
        if v not in SMOKING_STATUS_VALUES:
            raise ValueError(f"smoking_status must be one of {sorted(SMOKING_STATUS_VALUES)}")
        return v

    model_config = {
        "json_schema_extra": {
            "example": {
                "gender": "Male",
                "age": 67,
                "hypertension": 1,
                "heart_disease": 1,
                "ever_married": "Yes",
                "work_type": "Private",
                "Residence_type": "Urban",
                "avg_glucose_level": 228.69,
                "bmi": 36.6,
                "smoking_status": "formerly smoked",
            }
        }
    }


# ---------------------------------------------------------------------------
# Response schemas
# ---------------------------------------------------------------------------

class PredictResponse(BaseModel):
    """Full prediction response returned by POST /predict."""

    prediction: int = Field(..., description="Binary prediction: 0 = no stroke, 1 = stroke")
    probability: float = Field(..., description="Probability of stroke (0.0–1.0)")
    risk_category: str = Field(..., description="Application-defined risk tier")
    model_name: str = Field(..., description="Model name")
    model_version: str = Field(..., description="Model version, e.g. v1")
    shap_values: Dict[str, float] = Field(
        ...,
        description=(
            "Per-feature SHAP contributions for this prediction. "
            "Positive = pushes toward stroke, negative = pushes away from stroke."
        ),
    )
    all_models: Optional[list[Dict[str, Any]]] = Field(
        default=None,
        description="Predictions and benchmark accuracy/metrics from all 5 trained models run together.",
    )


class HealthResponse(BaseModel):
    """Response for GET /health."""

    status: Literal["healthy", "degraded"] = "healthy"
    model_loaded: bool
    model_version: str


class ModelInfoResponse(BaseModel):
    """Response for GET /model-info."""

    model_name: str
    version: str
    algorithm: str
    trained_at: str
    features: list[str]
    metrics: dict
    risk_thresholds: dict
    active_model: Optional[str] = None
    comparison: Optional[dict] = None
