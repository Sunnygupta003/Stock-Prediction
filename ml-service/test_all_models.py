"""
NeuroGuard — Multi-Model Prediction & SHAP Verification Script
Tests POST /predict for all 5 trained models + default active model.
"""

import json
import sys
import urllib.request

BASE_URL = "http://127.0.0.1:8000"

SAMPLE_PAYLOAD = {
    "gender": "Male",
    "age": 67.0,
    "hypertension": 1,
    "heart_disease": 1,
    "ever_married": "Yes",
    "work_type": "Private",
    "Residence_type": "Urban",
    "avg_glucose_level": 228.69,
    "bmi": 36.6,
    "smoking_status": "formerly smoked",
}

EXPECTED_KEYS = {
    "prediction",
    "probability",
    "risk_category",
    "model_name",
    "model_version",
    "shap_values",
}

EXPECTED_SHAP_FEATURES = {
    "age",
    "avg_glucose_level",
    "bmi",
    "hypertension",
    "heart_disease",
    "gender",
    "ever_married",
    "work_type",
    "Residence_type",
    "smoking_status",
}

MODELS = [
    None,  # Default active model
    "logistic_regression",
    "random_forest",
    "xgboost",
    "svm",
    "lightgbm",
]


def post_predict(payload: dict) -> dict:
    data = json.dumps(payload).encode("utf-8")
    req = urllib.request.Request(
        f"{BASE_URL}/predict",
        data=data,
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=30) as resp:
        return json.loads(resp.read().decode("utf-8"))


def main():
    print(f"Testing {BASE_URL}/predict across all 5 models...")
    for m in MODELS:
        payload = dict(SAMPLE_PAYLOAD)
        if m is not None:
            payload["model"] = m
        res = post_predict(payload)

        missing = EXPECTED_KEYS - set(res.keys())
        assert not missing, f"Missing keys for {m}: {missing}"
        assert res["prediction"] in (0, 1), f"Invalid prediction: {res['prediction']}"
        assert 0.0 <= res["probability"] <= 1.0, f"Invalid probability: {res['probability']}"
        assert set(res["shap_values"].keys()) == EXPECTED_SHAP_FEATURES, (
            f"SHAP keys mismatch for {m}: {set(res['shap_values'].keys())}"
        )

        label = m or "default (active)"
        print(
            f"  [PASS] {label:<22} -> model_name={res['model_name']:<20} "
            f"pred={res['prediction']} prob={res['probability']:.4f} "
            f"risk='{res['risk_category']}' shap_keys={len(res['shap_values'])}"
        )

    print("\nAll 5 models + default active model passed response shape & SHAP checks!")


if __name__ == "__main__":
    try:
        main()
    except Exception as exc:
        print(f"FAILED: {exc}", file=sys.stderr)
        sys.exit(1)
