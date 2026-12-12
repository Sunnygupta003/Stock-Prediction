"""
NeuroGuard ML Service — Multi-Model Predictor & SHAP Engine
============================================================
- Keeps the pure-NumPy predictor for Logistic Regression (zero sklearn inference dependency).
- Loads joblib pipelines for Random Forest, XGBoost, SVM, and LightGBM.
- Computes SHAP values using:
    * LinearExplainer for Logistic Regression
    * TreeExplainer for Random Forest, XGBoost, LightGBM
    * KernelExplainer (small background sample) for SVM
- Aggregates transformed OHE SHAP values back to the 10 original input features
  so the response shape remains identical for SHAPChart.jsx.
"""

import json
import logging
import math
from pathlib import Path
from typing import Any, Dict, Optional

import joblib
import numpy as np
import pandas as pd
import shap

logger = logging.getLogger(__name__)

_HERE = Path(__file__).resolve()
_ML_SERVICE_ROOT = _HERE.parent.parent
_MODELS_DIR = _ML_SERVICE_ROOT / "models"
_REPORTS_DIR = _ML_SERVICE_ROOT / "reports"

SUPPORTED_MODELS = [
    "logistic_regression",
    "random_forest",
    "xgboost",
    "svm",
    "lightgbm",
]

_RISK_THRESHOLDS = {
    "Lower Predicted Risk": (0.0, 0.2),
    "Moderate Predicted Risk": (0.2, 0.5),
    "Higher Predicted Risk": (0.5, 1.0),
}


def _classify_risk(probability: float) -> str:
    for category, (low, high) in _RISK_THRESHOLDS.items():
        if low <= probability < high:
            return category
    return "Higher Predicted Risk"


def _sigmoid(x: float) -> float:
    if x >= 0:
        return 1.0 / (1.0 + math.exp(-x))
    exp_x = math.exp(x)
    return exp_x / (1.0 + exp_x)


class Predictor:
    """Multi-model stroke risk predictor with per-model SHAP explainers."""

    def __init__(self) -> None:
        self._loaded = False
        self._active_model: str = "lightgbm"
        self._metadata_by_model: Dict[str, Dict[str, Any]] = {}
        self._pipelines: Dict[str, Any] = {}
        self._explainers: Dict[str, Any] = {}
        self._comparison: Dict[str, Any] = {}

        # Pure-NumPy Logistic Regression state
        self._lr_weights: Dict[str, Any] = {}
        self._num_features: list[str] = []
        self._num_medians: np.ndarray = np.array([])
        self._num_means: np.ndarray = np.array([])
        self._num_stds: np.ndarray = np.array([])
        self._bin_features: list[str] = []
        self._bin_fills: list[float] = []
        self._cat_features: list[str] = []
        self._cat_fills: list[str] = []
        self._ohe_categories: list[list[str]] = []
        self._lr_coef: np.ndarray = np.array([])
        self._lr_intercept: float = 0.0

    def load(self) -> None:
        """Load all trained models, weights, metadata, and SHAP explainers."""
        comp_path = _REPORTS_DIR / "model_comparison.json"
        if comp_path.exists():
            with open(comp_path, "r", encoding="utf-8") as f:
                self._comparison = json.load(f)
            if self._comparison.get("best_model") in SUPPORTED_MODELS:
                self._active_model = self._comparison["best_model"]

        # 1. Load Pure-NumPy weights for Logistic Regression
        lr_weights_path = _MODELS_DIR / "logistic_regression" / "model_weights.json"
        if not lr_weights_path.exists():
            lr_weights_path = _MODELS_DIR / "stroke_model_v1" / "model_weights.json"

        if not lr_weights_path.exists():
            raise FileNotFoundError(
                f"Logistic regression model_weights.json not found at {lr_weights_path}."
            )

        with open(lr_weights_path, "r", encoding="utf-8") as f:
            self._lr_weights = json.load(f)

        pre = self._lr_weights["preprocessing"]
        self._num_features = pre["numeric"]["features"]
        self._num_medians = np.array(pre["numeric"]["imputer_medians"], dtype=float)
        self._num_means = np.array(pre["numeric"]["scaler_means"], dtype=float)
        self._num_stds = np.array(pre["numeric"]["scaler_stds"], dtype=float)
        self._bin_features = pre["binary"]["features"]
        self._bin_fills = pre["binary"]["imputer_fills"]
        self._cat_features = pre["categorical"]["features"]
        self._cat_fills = pre["categorical"]["imputer_fills"]
        self._ohe_categories = pre["categorical"]["ohe_categories"]
        self._lr_coef = np.array(self._lr_weights["classifier"]["coef"], dtype=float)
        self._lr_intercept = float(self._lr_weights["classifier"]["intercept"])

        # 2. Load metadata & pipelines for all 5 models
        for name in SUPPORTED_MODELS:
            model_dir = _MODELS_DIR / name
            meta_path = model_dir / "metadata.json"
            if meta_path.exists():
                with open(meta_path, "r", encoding="utf-8") as f:
                    meta = json.load(f)
                self._metadata_by_model[name] = meta
                if meta.get("is_active"):
                    self._active_model = name

            joblib_path = model_dir / "model.joblib"
            if joblib_path.exists():
                pipe = joblib.load(joblib_path)
                self._pipelines[name] = pipe
                clf = pipe.named_steps["classifier"]

                try:
                    if name == "logistic_regression":
                        bg = np.zeros((1, len(self._lr_coef)), dtype=float)
                        self._explainers[name] = shap.LinearExplainer(clf, bg)
                    elif name in ("random_forest", "xgboost", "lightgbm"):
                        self._explainers[name] = shap.TreeExplainer(clf)
                    elif name == "svm":
                        bg_path = model_dir / "shap_background.joblib"
                        bg = joblib.load(bg_path) if bg_path.exists() else np.zeros((1, len(self._lr_coef)))
                        self._explainers[name] = shap.KernelExplainer(clf.predict_proba, bg)
                except Exception as exc:
                    logger.warning("Could not initialize SHAP explainer for %s: %s", name, exc)

        self._loaded = True
        logger.info(
            "Predictor ready — loaded=%s, active_model=%s",
            list(self._metadata_by_model.keys()),
            self._active_model,
        )

    def _preprocess_numpy(self, features: Dict[str, Any]) -> np.ndarray:
        """Pure-NumPy preprocessing identical to sklearn ColumnTransformer."""
        parts: list[float] = []

        for i, feat in enumerate(self._num_features):
            raw = features.get(feat)
            val = float(raw) if raw is not None else self._num_medians[i]
            if math.isnan(val):
                val = self._num_medians[i]
            parts.append((val - self._num_means[i]) / self._num_stds[i])

        for i, feat in enumerate(self._bin_features):
            raw = features.get(feat)
            parts.append(float(self._bin_fills[i]) if raw is None else float(raw))

        for i, feat in enumerate(self._cat_features):
            raw = features.get(feat)
            if raw is None or str(raw) == "":
                raw = self._cat_fills[i]
            raw_str = str(raw)
            for cat_val in self._ohe_categories[i]:
                parts.append(1.0 if raw_str == cat_val else 0.0)

        return np.array(parts, dtype=float)

    def _aggregate_shap_to_original(
        self, shap_vec: np.ndarray, preprocessor: Any = None
    ) -> Dict[str, float]:
        """Aggregate transformed SHAP vector back to the 10 original input features."""
        feature_names = self._num_features + self._bin_features + self._cat_features
        aggregated: Dict[str, float] = {feat: 0.0 for feat in feature_names}

        col_idx = 0
        for feat in self._num_features:
            if col_idx < len(shap_vec):
                aggregated[feat] += float(shap_vec[col_idx])
            col_idx += 1

        for feat in self._bin_features:
            if col_idx < len(shap_vec):
                aggregated[feat] += float(shap_vec[col_idx])
            col_idx += 1

        ohe_cats = self._ohe_categories
        if preprocessor is not None:
            try:
                ohe_cats = preprocessor.named_transformers_["cat"].named_steps["ohe"].categories_
            except Exception:
                pass

        for i, feat in enumerate(self._cat_features):
            n_cats = len(ohe_cats[i]) if i < len(ohe_cats) else 0
            for _ in range(n_cats):
                if col_idx < len(shap_vec):
                    aggregated[feat] += float(shap_vec[col_idx])
                col_idx += 1

        return {k: round(v, 6) for k, v in aggregated.items()}

    def _compute_shap(self, model_name: str, features: Dict[str, Any], x_trans: np.ndarray) -> Dict[str, float]:
        explainer = self._explainers.get(model_name)
        pipe = self._pipelines.get(model_name)
        pre = pipe.named_steps["preprocessor"] if pipe is not None else None

        if explainer is None:
            # Fallback to linear approximation
            return self._aggregate_shap_to_original(self._lr_coef * x_trans.ravel(), pre)

        x_2d = x_trans.reshape(1, -1)
        if model_name == "svm":
            sv = explainer.shap_values(x_2d, nsamples=60, silent=True)
        else:
            sv = explainer.shap_values(x_2d)

        # Normalize SHAP output across classifiers & SHAP versions
        if isinstance(sv, list):
            # [class_0_arr, class_1_arr]
            arr = np.asarray(sv[1] if len(sv) > 1 else sv[0])
            vec = arr[0] if arr.ndim > 1 else arr
        else:
            arr = np.asarray(sv)
            if arr.ndim == 3:
                # (1, n_features, 2) -> take class 1
                vec = arr[0, :, 1] if arr.shape[2] > 1 else arr[0, :, 0]
            elif arr.ndim == 2:
                vec = arr[0]
            else:
                vec = arr

        return self._aggregate_shap_to_original(vec, pre)

    def _predict_probability_only(self, model_name: str, features: Dict[str, Any]) -> tuple[float, Optional[np.ndarray]]:
        """Run fast forward pass for a single model, returning (probability, x_transformed)."""
        if model_name == "logistic_regression":
            x_vec = self._preprocess_numpy(features)
            logit = float(np.dot(self._lr_coef, x_vec) + self._lr_intercept)
            return _sigmoid(logit), x_vec

        pipe = self._pipelines.get(model_name)
        if pipe is None:
            raise RuntimeError(f"Joblib pipeline not found for model '{model_name}'.")
        clean_row = {k: features[k] for k in (self._num_features + self._bin_features + self._cat_features)}
        df_row = pd.DataFrame([clean_row])
        probability = float(pipe.predict_proba(df_row)[0, 1])
        return probability, None

    def predict(self, features: Dict[str, Any]) -> Dict[str, Any]:
        if not self._loaded:
            raise RuntimeError("Model not loaded. Call predictor.load() first.")

        requested_model = features.get("model") or self._active_model
        if requested_model not in SUPPORTED_MODELS:
            raise ValueError(f"Unsupported model '{requested_model}'. Choose from {SUPPORTED_MODELS}.")

        # Run all 5 models together on the user's input
        all_models_results: list[Dict[str, Any]] = []
        primary_prob = 0.0
        primary_pred = 0
        primary_risk = "Lower Predicted Risk"
        primary_x_vec: Optional[np.ndarray] = None

        for name in SUPPORTED_MODELS:
            meta = self._metadata_by_model.get(name, {})
            threshold = float(meta.get("threshold", 0.5))
            prob, x_vec = self._predict_probability_only(name, features)
            pred = 1 if prob >= threshold else 0
            risk = _classify_risk(prob)
            metrics = meta.get("metrics", {})

            all_models_results.append({
                "model_name": name,
                "display_name": meta.get("display_name", name),
                "prediction": pred,
                "probability": round(prob, 6),
                "risk_category": risk,
                "threshold": threshold,
                "accuracy": metrics.get("accuracy"),
                "recall": metrics.get("recall"),
                "roc_auc": metrics.get("roc_auc"),
                "is_active": (name == self._active_model),
            })

            if name == requested_model:
                primary_prob = prob
                primary_pred = pred
                primary_risk = risk
                primary_x_vec = x_vec

        # Compute SHAP for the primary model
        if requested_model == "logistic_regression" and primary_x_vec is not None:
            shap_values = self._compute_shap("logistic_regression", features, primary_x_vec)
        else:
            pipe = self._pipelines.get(requested_model)
            clean_row = {k: features[k] for k in (self._num_features + self._bin_features + self._cat_features)}
            df_row = pd.DataFrame([clean_row])
            x_trans = pipe.named_steps["preprocessor"].transform(df_row)
            shap_values = self._compute_shap(requested_model, features, x_trans)

        meta_primary = self._metadata_by_model.get(requested_model, {})

        return {
            "prediction": primary_pred,
            "probability": round(primary_prob, 6),
            "risk_category": primary_risk,
            "model_name": requested_model,
            "model_version": meta_primary.get("version", "v1"),
            "shap_values": shap_values,
            "all_models": all_models_results,
        }

    def get_metadata(self, model_name: Optional[str] = None) -> Dict[str, Any]:
        target = model_name or self._active_model
        return self._metadata_by_model.get(target, {})

    def get_comparison(self) -> Dict[str, Any]:
        return self._comparison

    @property
    def active_model(self) -> str:
        return self._active_model

    @property
    def is_loaded(self) -> bool:
        return self._loaded

    @property
    def model_version(self) -> str:
        return self.get_metadata().get("version", "v1")


predictor = Predictor()
