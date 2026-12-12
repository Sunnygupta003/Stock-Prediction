"""
NeuroGuard — Model Weight Exporter
===================================
Run this script ONCE to extract all model internals from the saved
Joblib pipeline into a portable JSON file.

After running this, the FastAPI service loads model_weights.json
instead of model.joblib — no sklearn required at inference time.

Usage (from ml-service/ directory):
    python training/export_weights.py

Output:
    ml-service/models/stroke_model_v1/model_weights.json

Requirements:
    sklearn must be importable (run this from an environment where it works,
    or on a machine without AppLocker restrictions).
"""

import json
import sys
from pathlib import Path

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")
if hasattr(sys.stderr, "reconfigure"):
    sys.stderr.reconfigure(encoding="utf-8")

# ─── Paths ───────────────────────────────────────────────────────────────────
HERE = Path(__file__).resolve()
ML_SERVICE_ROOT = HERE.parent.parent
MODEL_DIR = ML_SERVICE_ROOT / "models" / "stroke_model_v1"
MODEL_PATH = MODEL_DIR / "model.joblib"
OUTPUT_PATH = MODEL_DIR / "model_weights.json"

print("=" * 65)
print("  NeuroGuard — Model Weight Exporter")
print("=" * 65)
print(f"  Loading from : {MODEL_PATH}")
print(f"  Saving to    : {OUTPUT_PATH}")
print()

# ─── Imports ─────────────────────────────────────────────────────────────────
try:
    import joblib
    import numpy as np
    print("  ✔ joblib, numpy loaded")
except ImportError as e:
    print(f"  ✘ Missing dependency: {e}")
    sys.exit(1)

try:
    import sklearn
    print(f"  ✔ sklearn {sklearn.__version__} loaded")
except ImportError as e:
    print(f"  ✘ sklearn not available: {e}")
    print("  Run this script from an environment where sklearn is accessible.")
    sys.exit(1)

import sys
if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")
if hasattr(sys.stderr, "reconfigure"):
    sys.stderr.reconfigure(encoding="utf-8")

# ─── Load pipeline ───────────────────────────────────────────────────────────
print("\n1. Loading pipeline from disk...")
loaded_model = joblib.load(MODEL_PATH)
if isinstance(loaded_model, dict):
    print("   Loaded dictionary model bundle")
    preprocessor = loaded_model["preprocessor"]
    classifier = loaded_model["classifier"]
else:
    print(f"   Pipeline steps: {[s[0] for s in loaded_model.steps]}")
    preprocessor = loaded_model.named_steps["preprocessor"]  # ColumnTransformer
    classifier = loaded_model.named_steps["classifier"]      # LogisticRegression

# ─── Extract preprocessor internals ──────────────────────────────────────────
print("\n2. Extracting preprocessor internals...")

# num transformer: SimpleImputer(median) + StandardScaler
num_tf    = preprocessor.named_transformers_["num"]
imputer   = num_tf.named_steps["imputer"]
scaler    = num_tf.named_steps["scaler"]

# bin transformer: SimpleImputer(most_frequent) — no scaling
bin_tf    = preprocessor.named_transformers_["bin"]
bin_imp   = bin_tf.named_steps["imputer"]

# cat transformer: SimpleImputer(most_frequent) + OneHotEncoder
cat_tf    = preprocessor.named_transformers_["cat"]
cat_imp   = cat_tf.named_steps["imputer"]
ohe       = cat_tf.named_steps["encoder"]

# Feature column definitions (must match training order)
NUMERIC_FEATURES     = ["age", "avg_glucose_level", "bmi"]
BINARY_FEATURES      = ["hypertension", "heart_disease"]
CATEGORICAL_FEATURES = ["gender", "ever_married", "work_type", "Residence_type", "smoking_status"]

# OHE categories (list of arrays)
ohe_categories = [cats.tolist() for cats in ohe.categories_]

print(f"   Numeric features     : {NUMERIC_FEATURES}")
print(f"   Numeric imputer med  : {imputer.statistics_.tolist()}")
print(f"   Scaler means         : {scaler.mean_.tolist()}")
print(f"   Scaler stds          : {scaler.scale_.tolist()}")
print(f"   Binary features      : {BINARY_FEATURES}")
print(f"   Binary imputer fill  : {bin_imp.statistics_.tolist()}")
print(f"   Categorical features : {CATEGORICAL_FEATURES}")
print(f"   Cat imputer fill     : {cat_imp.statistics_.tolist()}")
for feat, cats in zip(CATEGORICAL_FEATURES, ohe_categories):
    print(f"   OHE {feat}: {cats}")

# ─── Extract classifier internals ────────────────────────────────────────────
print("\n3. Extracting classifier internals...")

# LogisticRegression: coef_ shape (1, n_features), intercept_ shape (1,)
coef      = classifier.coef_[0].tolist()
intercept = float(classifier.intercept_[0])

print(f"   Algorithm   : Logistic Regression")
print(f"   Coef length : {len(coef)}")
print(f"   Intercept   : {intercept:.6f}")

# ─── Verify total feature count ──────────────────────────────────────────────
n_ohe_cols = sum(len(cats) for cats in ohe_categories)
n_total    = len(NUMERIC_FEATURES) + len(BINARY_FEATURES) + n_ohe_cols
print(f"\n4. Feature dimension check:")
print(f"   Numeric ({len(NUMERIC_FEATURES)}) + Binary ({len(BINARY_FEATURES)}) + OHE ({n_ohe_cols}) = {n_total}")
print(f"   Coef vector length = {len(coef)}")

if len(coef) != n_total:
    print(f"\n  ✘ Mismatch! Expected {n_total} features but got {len(coef)} coefficients.")
    print("     Check that feature column order matches the ColumnTransformer.")
    sys.exit(1)

print(f"   ✔ Match confirmed")

# ─── Build weights dict ───────────────────────────────────────────────────────
print("\n5. Serialising weights to JSON...")

weights = {
    "schema_version": 1,
    "algorithm": "LogisticRegression",
    "feature_order": NUMERIC_FEATURES + BINARY_FEATURES + CATEGORICAL_FEATURES,
    "preprocessing": {
        "numeric": {
            "features": NUMERIC_FEATURES,
            "imputer_medians": imputer.statistics_.tolist(),
            "scaler_means":    scaler.mean_.tolist(),
            "scaler_stds":     scaler.scale_.tolist(),
        },
        "binary": {
            "features":       BINARY_FEATURES,
            "imputer_fills":  bin_imp.statistics_.tolist(),
        },
        "categorical": {
            "features":       CATEGORICAL_FEATURES,
            "imputer_fills":  cat_imp.statistics_.tolist(),
            "ohe_categories": ohe_categories,
        },
    },
    "classifier": {
        "coef":      coef,
        "intercept": intercept,
    },
}

with open(OUTPUT_PATH, "w", encoding="utf-8") as f:
    json.dump(weights, f, indent=2)

print(f"   ✔ Saved to {OUTPUT_PATH}")
print(f"   File size: {OUTPUT_PATH.stat().st_size / 1024:.1f} KB")
print()
print("=" * 65)
print("  Export complete. FastAPI service can now start without sklearn.")
print("=" * 65)
