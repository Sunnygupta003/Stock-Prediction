"""
NeuroGuard — Multi-Model Training, Evaluation & Reporting Pipeline
===================================================================
Trains 5 clinical stroke prediction models + DummyClassifier baseline:
  1. Logistic Regression
  2. Random Forest
  3. XGBoost
  4. SVM (RBF kernel, probability=True)
  5. LightGBM
  (+ DummyClassifier most_frequent reference)

- Reproducible (random_state=42 everywhere)
- Zero data leakage: SMOTE runs exclusively inside imblearn Pipeline on training folds
- Stratified 80/20 train/test split; Stratified 5-fold CV + GridSearchCV (scoring='roc_auc')
- Threshold tuning on CV out-of-fold probabilities (0.05–0.80) maximizing F2 score
- Saves all reports, plots, and joblib/metadata artifacts under ml-service/reports/ and ml-service/models/
"""

import json
import os
import sys
import time
import warnings
from datetime import datetime, timezone
from pathlib import Path

import joblib
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
from imblearn.over_sampling import SMOTE
from imblearn.pipeline import Pipeline as ImbPipeline
from lightgbm import LGBMClassifier
from sklearn.base import clone
from sklearn.calibration import calibration_curve
from sklearn.compose import ColumnTransformer
from sklearn.dummy import DummyClassifier
from sklearn.ensemble import RandomForestClassifier
from sklearn.impute import SimpleImputer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (
    accuracy_score,
    average_precision_score,
    balanced_accuracy_score,
    brier_score_loss,
    cohen_kappa_score,
    confusion_matrix,
    f1_score,
    fbeta_score,
    log_loss,
    matthews_corrcoef,
    precision_recall_curve,
    precision_score,
    recall_score,
    roc_auc_score,
    roc_curve,
)
from sklearn.model_selection import GridSearchCV, StratifiedKFold, train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler
from sklearn.svm import SVC
from xgboost import XGBClassifier

warnings.filterwarnings("ignore")

RANDOM_STATE = 42

HERE = Path(__file__).resolve()
ML_ROOT = HERE.parent.parent
DATA_PATH = ML_ROOT / "data" / "healthcare-dataset-stroke-data.csv"
REPORTS_DIR = ML_ROOT / "reports"
MODELS_DIR = ML_ROOT / "models"

NUM_FEATURES = ["age", "avg_glucose_level", "bmi"]
CAT_FEATURES = ["gender", "ever_married", "work_type", "Residence_type", "smoking_status"]
BIN_FEATURES = ["hypertension", "heart_disease"]
ALL_FEATURES = NUM_FEATURES + BIN_FEATURES + CAT_FEATURES

MODEL_DISPLAY_NAMES = {
    "dummy_baseline": "Dummy Baseline (Most Frequent)",
    "logistic_regression": "Logistic Regression",
    "random_forest": "Random Forest",
    "xgboost": "XGBoost",
    "svm": "SVM (RBF Kernel)",
    "lightgbm": "LightGBM",
}


def load_and_clean_data(path: Path):
    df = pd.read_csv(path)
    if "id" in df.columns:
        df = df.drop(columns=["id"])
    # Drop the single gender="Other" row
    df = df[df["gender"] != "Other"].copy()
    df["bmi"] = pd.to_numeric(df["bmi"], errors="coerce")
    X = df[ALL_FEATURES].copy()
    y = df["stroke"].astype(int).values
    return X, y


def build_preprocessor() -> ColumnTransformer:
    num_pipe = Pipeline([
        ("imputer", SimpleImputer(strategy="median")),
        ("scaler", StandardScaler()),
    ])
    cat_pipe = Pipeline([
        ("imputer", SimpleImputer(strategy="most_frequent")),
        ("ohe", OneHotEncoder(handle_unknown="ignore", sparse_output=False)),
    ])
    return ColumnTransformer(
        transformers=[
            ("num", num_pipe, NUM_FEATURES),
            ("bin", "passthrough", BIN_FEATURES),
            ("cat", cat_pipe, CAT_FEATURES),
        ],
        remainder="drop",
    )


def compute_metrics(y_true: np.ndarray, y_prob: np.ndarray, threshold: float = 0.5) -> dict:
    y_pred = (y_prob >= threshold).astype(int)
    tn, fp, fn, tp = confusion_matrix(y_true, y_pred, labels=[0, 1]).ravel()
    specificity = float(tn / (tn + fp)) if (tn + fp) > 0 else 0.0

    # Safe ROC-AUC / PR-AUC for edge cases
    roc_auc = float(roc_auc_score(y_true, y_prob)) if len(np.unique(y_true)) > 1 else 0.5
    pr_auc = float(average_precision_score(y_true, y_prob)) if len(np.unique(y_true)) > 1 else 0.0
    try:
        ll = float(log_loss(y_true, np.clip(y_prob, 1e-15, 1 - 1e-15), labels=[0, 1]))
    except Exception:
        ll = 0.0

    return {
        "accuracy": round(float(accuracy_score(y_true, y_pred)), 4),
        "balanced_accuracy": round(float(balanced_accuracy_score(y_true, y_pred)), 4),
        "precision": round(float(precision_score(y_true, y_pred, zero_division=0)), 4),
        "recall": round(float(recall_score(y_true, y_pred, zero_division=0)), 4),
        "specificity": round(specificity, 4),
        "f1": round(float(f1_score(y_true, y_pred, zero_division=0)), 4),
        "f2": round(float(fbeta_score(y_true, y_pred, beta=2, zero_division=0)), 4),
        "roc_auc": round(roc_auc, 4),
        "pr_auc": round(pr_auc, 4),
        "mcc": round(float(matthews_corrcoef(y_true, y_pred)), 4),
        "kappa": round(float(cohen_kappa_score(y_true, y_pred)), 4),
        "brier_score": round(float(brier_score_loss(y_true, y_prob)), 4),
        "log_loss": round(ll, 4),
        "tn": int(tn),
        "fp": int(fp),
        "fn": int(fn),
        "tp": int(tp),
    }


def tune_threshold(y_true: np.ndarray, y_prob: np.ndarray) -> float:
    best_thresh = 0.5
    best_f2 = -1.0
    for t in np.arange(0.05, 0.805, 0.01):
        y_pred = (y_prob >= t).astype(int)
        f2 = fbeta_score(y_true, y_pred, beta=2, zero_division=0)
        if f2 > best_f2:
            best_f2 = f2
            best_thresh = float(round(t, 2))
    return best_thresh


def get_transformed_feature_names(preprocessor: ColumnTransformer) -> list[str]:
    names = list(NUM_FEATURES) + list(BIN_FEATURES)
    ohe = preprocessor.named_transformers_["cat"].named_steps["ohe"]
    for col, cats in zip(CAT_FEATURES, ohe.categories_):
        for c in cats:
            names.append(f"{col}_{c}")
    return names


def export_lr_weights(pipeline: ImbPipeline, out_path: Path) -> None:
    pre = pipeline.named_steps["preprocessor"]
    clf = pipeline.named_steps["classifier"]

    num_pipe = pre.named_transformers_["num"]
    num_imp = num_pipe.named_steps["imputer"]
    num_scl = num_pipe.named_steps["scaler"]

    cat_pipe = pre.named_transformers_["cat"]
    cat_imp = cat_pipe.named_steps["imputer"]
    cat_ohe = cat_pipe.named_steps["ohe"]

    weights = {
        "algorithm": "LogisticRegression",
        "preprocessing": {
            "numeric": {
                "features": NUM_FEATURES,
                "imputer_medians": [float(x) for x in num_imp.statistics_],
                "scaler_means": [float(x) for x in num_scl.mean_],
                "scaler_stds": [float(x) for x in num_scl.scale_],
            },
            "binary": {
                "features": BIN_FEATURES,
                "imputer_fills": [0.0, 0.0],
            },
            "categorical": {
                "features": CAT_FEATURES,
                "imputer_fills": [str(x) for x in cat_imp.statistics_],
                "ohe_categories": [[str(c) for c in cats] for cats in cat_ohe.categories_],
            },
        },
        "classifier": {
            "coef": [float(x) for x in clf.coef_.ravel()],
            "intercept": float(clf.intercept_[0]),
        },
    }
    with open(out_path, "w", encoding="utf-8") as f:
        json.dump(weights, f, indent=2)


def plot_confusion_matrix(cm_vals: tuple[int, int, int, int], title: str, out_path: Path) -> None:
    tn, fp, fn, tp = cm_vals
    mat = np.array([[tn, fp], [fn, tp]])
    fig, ax = plt.subplots(figsize=(5.2, 4.4), dpi=140)
    im = ax.imshow(mat, cmap="Blues")
    ax.set_xticks([0, 1])
    ax.set_yticks([0, 1])
    ax.set_xticklabels(["Predicted: No", "Predicted: Stroke"])
    ax.set_yticklabels(["Actual: No", "Actual: Stroke"])
    ax.set_title(title, fontsize=11, fontweight="bold", pad=12)

    thresh = mat.max() / 2.0 if mat.max() > 0 else 0.5
    labels = [["TN", "FP"], ["FN", "TP"]]
    for i in range(2):
        for j in range(2):
            color = "white" if mat[i, j] > thresh else "#0F172A"
            ax.text(j, i, f"{labels[i][j]}\n{mat[i, j]}", ha="center", va="center", color=color, fontsize=11, fontweight="bold")

    fig.colorbar(im, ax=ax, fraction=0.046, pad=0.04)
    plt.tight_layout()
    fig.savefig(out_path)
    plt.close(fig)


def plot_feature_importance(names: list[str], values: np.ndarray, title: str, out_path: Path, is_coef: bool = False) -> None:
    idx = np.argsort(np.abs(values))[-15:]
    top_names = [names[i] for i in idx]
    top_vals = values[idx]

    fig, ax = plt.subplots(figsize=(7.5, 5.2), dpi=140)
    if is_coef:
        colors = ["#F43F5E" if v > 0 else "#10B981" for v in top_vals]
    else:
        colors = "#0EA5E9"
    ax.barh(top_names, top_vals, color=colors)
    ax.set_title(title, fontsize=11, fontweight="bold", pad=10)
    ax.set_xlabel("Coefficient" if is_coef else "Importance")
    ax.grid(axis="x", alpha=0.25)
    plt.tight_layout()
    fig.savefig(out_path)
    plt.close(fig)


def main():
    REPORTS_DIR.mkdir(parents=True, exist_ok=True)
    MODELS_DIR.mkdir(parents=True, exist_ok=True)

    print("Loading dataset:", DATA_PATH)
    X, y = load_and_clean_data(DATA_PATH)
    print(f"Dataset shape after dropping id & gender='Other': {X.shape}, positive rate: {y.mean():.4f} ({y.sum()}/{len(y)})")

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.20, stratify=y, random_state=RANDOM_STATE
    )

    skf = StratifiedKFold(n_splits=5, shuffle=True, random_state=RANDOM_STATE)

    model_specs = [
        {
            "name": "dummy_baseline",
            "clf": DummyClassifier(strategy="most_frequent"),
            "grid": None,
            "is_ml": False,
        },
        {
            "name": "logistic_regression",
            "clf": LogisticRegression(max_iter=2000, random_state=RANDOM_STATE),
            "grid": {
                "classifier__C": [0.05, 0.1, 0.5, 1.0, 5.0],
                "classifier__penalty": ["l2"],
            },
            "is_ml": True,
        },
        {
            "name": "random_forest",
            "clf": RandomForestClassifier(random_state=RANDOM_STATE, n_jobs=-1),
            "grid": {
                "classifier__n_estimators": [150, 300],
                "classifier__max_depth": [5, 8, 12],
                "classifier__min_samples_leaf": [2, 5],
            },
            "is_ml": True,
        },
        {
            "name": "xgboost",
            "clf": XGBClassifier(random_state=RANDOM_STATE, eval_metric="logloss", n_jobs=-1),
            "grid": {
                "classifier__n_estimators": [150, 250],
                "classifier__max_depth": [3, 5],
                "classifier__learning_rate": [0.03, 0.08],
            },
            "is_ml": True,
        },
        {
            "name": "svm",
            "clf": SVC(kernel="rbf", probability=True, random_state=RANDOM_STATE),
            "grid": {
                "classifier__C": [0.5, 1.0, 2.0],
                "classifier__gamma": ["scale", 0.05],
            },
            "is_ml": True,
        },
        {
            "name": "lightgbm",
            "clf": LGBMClassifier(random_state=RANDOM_STATE, verbose=-1, n_jobs=-1),
            "grid": {
                "classifier__n_estimators": [150, 250],
                "classifier__max_depth": [3, 5],
                "classifier__learning_rate": [0.03, 0.08],
                "classifier__num_leaves": [15, 31],
            },
            "is_ml": True,
        },
    ]

    log_lines = [
        f"NeuroGuard Multi-Model Training Log — {datetime.now(timezone.utc).isoformat()}",
        f"Dataset: {DATA_PATH.name} | Rows: {len(X)} | Train: {len(X_train)} | Test: {len(X_test)}",
        "=" * 80,
    ]

    all_results = []
    roc_plot_data = []
    pr_plot_data = []
    cal_plot_data = []

    for spec in model_specs:
        name = spec["name"]
        display_name = MODEL_DISPLAY_NAMES[name]
        print(f"\n--- Training {display_name} ({name}) ---")
        t0 = time.time()

        if name == "dummy_baseline":
            pipe = Pipeline([
                ("preprocessor", build_preprocessor()),
                ("classifier", spec["clf"]),
            ])
            best_params = {"strategy": "most_frequent"}
            best_estimator = pipe
        else:
            pipe = ImbPipeline([
                ("preprocessor", build_preprocessor()),
                ("smote", SMOTE(random_state=RANDOM_STATE)),
                ("classifier", spec["clf"]),
            ])
            gs = GridSearchCV(
                estimator=pipe,
                param_grid=spec["grid"],
                scoring="roc_auc",
                cv=skf,
                n_jobs=-1,
                refit=True,
            )
            gs.fit(X_train, y_train)
            best_estimator = gs.best_estimator_
            best_params = {k.replace("classifier__", ""): v for k, v in gs.best_params_.items()}

        # 5-Fold CV evaluation + out-of-fold probabilities for threshold tuning
        oof_probs = np.zeros(len(X_train), dtype=float)
        cv_fold_metrics = []
        for train_idx, val_idx in skf.split(X_train, y_train):
            X_tr_f, y_tr_f = X_train.iloc[train_idx], y_train[train_idx]
            X_val_f, y_val_f = X_train.iloc[val_idx], y_train[val_idx]
            fold_est = clone(best_estimator)
            fold_est.fit(X_tr_f, y_tr_f)
            val_probs = fold_est.predict_proba(X_val_f)[:, 1]
            oof_probs[val_idx] = val_probs
            cv_fold_metrics.append(compute_metrics(y_val_f, val_probs, threshold=0.5))

        # Mean +/- std across CV folds
        metric_keys = [k for k in cv_fold_metrics[0].keys() if k not in ("tn", "fp", "fn", "tp")]
        cv_summary = {}
        for k in metric_keys:
            vals = [m[k] for m in cv_fold_metrics]
            cv_summary[k] = {
                "mean": round(float(np.mean(vals)), 4),
                "std": round(float(np.std(vals)), 4),
                "formatted": f"{np.mean(vals):.4f} ± {np.std(vals):.4f}",
            }

        # Tune threshold on CV OOF probabilities (never on test set)
        chosen_threshold = 0.5 if name == "dummy_baseline" else tune_threshold(y_train, oof_probs)

        # Fit final estimator on full 80% training set
        best_estimator.fit(X_train, y_train)
        test_probs = best_estimator.predict_proba(X_test)[:, 1]

        test_default = compute_metrics(y_test, test_probs, threshold=0.5)
        test_tuned = compute_metrics(y_test, test_probs, threshold=chosen_threshold)

        elapsed = round(time.time() - t0, 2)
        print(f"  Best params: {best_params}")
        print(f"  Tuned threshold (CV F2): {chosen_threshold}")
        print(f"  Test ROC-AUC: {test_tuned['roc_auc']:.4f} | Test Recall@tuned: {test_tuned['recall']:.4f} | Test F2@tuned: {test_tuned['f2']:.4f} | Time: {elapsed}s")

        log_lines.append(f"\nModel: {display_name} ({name})")
        log_lines.append(f"  Training Time: {elapsed}s")
        log_lines.append(f"  Best Hyperparameters: {json.dumps(best_params)}")
        log_lines.append(f"  Tuned Threshold (CV F2): {chosen_threshold}")
        log_lines.append(f"  Test (Default 0.5): ROC-AUC={test_default['roc_auc']} Recall={test_default['recall']} F1={test_default['f1']} Acc={test_default['accuracy']}")
        log_lines.append(f"  Test (Tuned {chosen_threshold}): ROC-AUC={test_tuned['roc_auc']} Recall={test_tuned['recall']} F1={test_tuned['f1']} F2={test_tuned['f2']} Acc={test_tuned['accuracy']}")

        record = {
            "model": name,
            "display_name": display_name,
            "is_ml": spec["is_ml"],
            "best_params": best_params,
            "training_time_sec": elapsed,
            "tuned_threshold": chosen_threshold,
            "cv": cv_summary,
            "test_default": test_default,
            "test_tuned": test_tuned,
        }
        all_results.append(record)

        # Confusion Matrix PNG (at tuned threshold for ML models, 0.5 for dummy)
        cm_tuple = (test_tuned["tn"], test_tuned["fp"], test_tuned["fn"], test_tuned["tp"])
        plot_confusion_matrix(
            cm_tuple,
            f"{display_name} (Threshold={chosen_threshold})",
            REPORTS_DIR / f"confusion_matrix_{name}.png",
        )

        if spec["is_ml"]:
            roc_plot_data.append((display_name, test_probs, test_tuned["roc_auc"]))
            pr_plot_data.append((display_name, test_probs, test_tuned["pr_auc"]))
            cal_plot_data.append((display_name, test_probs))

            # Save model artifact + metadata
            model_dir = MODELS_DIR / name
            model_dir.mkdir(parents=True, exist_ok=True)
            joblib.dump(best_estimator, model_dir / "model.joblib")

            if name == "logistic_regression":
                export_lr_weights(best_estimator, model_dir / "model_weights.json")
                # Keep legacy stroke_model_v1 synced as well
                legacy_dir = MODELS_DIR / "stroke_model_v1"
                legacy_dir.mkdir(parents=True, exist_ok=True)
                export_lr_weights(best_estimator, legacy_dir / "model_weights.json")

            if name == "svm":
                # Save 50 background samples (transformed) for SHAP KernelExplainer
                pre = best_estimator.named_steps["preprocessor"]
                X_tr_trans = pre.transform(X_train)
                rng = np.random.default_rng(RANDOM_STATE)
                sample_idx = rng.choice(len(X_tr_trans), size=min(50, len(X_tr_trans)), replace=False)
                joblib.dump(X_tr_trans[sample_idx], model_dir / "shap_background.joblib")

            # Feature importance / coefficient plots
            pre = best_estimator.named_steps["preprocessor"]
            feat_names = get_transformed_feature_names(pre)
            clf_fitted = best_estimator.named_steps["classifier"]
            if name == "logistic_regression":
                plot_feature_importance(
                    feat_names,
                    clf_fitted.coef_.ravel(),
                    "Logistic Regression — Feature Coefficients",
                    REPORTS_DIR / "feature_importance_logistic_regression.png",
                    is_coef=True,
                )
            elif name in ("random_forest", "xgboost", "lightgbm"):
                plot_feature_importance(
                    feat_names,
                    clf_fitted.feature_importances_,
                    f"{display_name} — Feature Importances",
                    REPORTS_DIR / f"feature_importance_{name}.png",
                    is_coef=False,
                )

            meta = {
                "model_name": name,
                "display_name": display_name,
                "version": "v1",
                "algorithm": display_name,
                "dataset_version": "fedesoriano_v1",
                "feature_version": "features_v1",
                "trained_at": datetime.now(timezone.utc).isoformat(),
                "features": ALL_FEATURES,
                "threshold": chosen_threshold,
                "hyperparameters": best_params,
                "metrics": test_tuned,
                "metrics_default_threshold": test_default,
                "cv_metrics": {k: v["formatted"] for k, v in cv_summary.items()},
                "risk_thresholds": {
                    "lower": [0.0, 0.2],
                    "moderate": [0.2, 0.5],
                    "higher": [0.5, 1.0],
                },
            }
            with open(model_dir / "metadata.json", "w", encoding="utf-8") as f:
                json.dump(meta, f, indent=2)

    # Combined ROC Curves Plot (5 ML models)
    fig, ax = plt.subplots(figsize=(7.5, 5.8), dpi=140)
    for label, probs, auc_val in roc_plot_data:
        fpr, tpr, _ = roc_curve(y_test, probs)
        ax.plot(fpr, tpr, lw=2, label=f"{label} (AUC = {auc_val:.4f})")
    ax.plot([0, 1], [0, 1], "k--", lw=1, alpha=0.6, label="Random (0.5000)")
    ax.set_title("ROC Curves — All 5 Stroke Prediction Models", fontsize=12, fontweight="bold")
    ax.set_xlabel("False Positive Rate (1 - Specificity)")
    ax.set_ylabel("True Positive Rate (Recall)")
    ax.legend(loc="lower right", fontsize=9)
    ax.grid(alpha=0.25)
    plt.tight_layout()
    fig.savefig(REPORTS_DIR / "roc_curves_all_models.png")
    plt.close(fig)

    # Combined PR Curves Plot (5 ML models)
    fig, ax = plt.subplots(figsize=(7.5, 5.8), dpi=140)
    for label, probs, ap_val in pr_plot_data:
        prec, rec, _ = precision_recall_curve(y_test, probs)
        ax.plot(rec, prec, lw=2, label=f"{label} (AP = {ap_val:.4f})")
    ax.axhline(y=float(y_test.mean()), color="gray", linestyle="--", lw=1, label=f"Baseline ({y_test.mean():.4f})")
    ax.set_title("Precision-Recall Curves — All 5 Stroke Prediction Models", fontsize=12, fontweight="bold")
    ax.set_xlabel("Recall (Sensitivity)")
    ax.set_ylabel("Precision")
    ax.legend(loc="upper right", fontsize=9)
    ax.grid(alpha=0.25)
    plt.tight_layout()
    fig.savefig(REPORTS_DIR / "pr_curves_all_models.png")
    plt.close(fig)

    # Calibration Curves Plot
    fig, ax = plt.subplots(figsize=(7.5, 5.8), dpi=140)
    for label, probs in cal_plot_data:
        prob_true, prob_pred = calibration_curve(y_test, probs, n_bins=10, strategy="uniform")
        ax.plot(prob_pred, prob_true, marker="o", lw=1.8, label=label)
    ax.plot([0, 1], [0, 1], "k--", lw=1, label="Perfectly Calibrated")
    ax.set_title("Calibration Curves — All 5 Stroke Prediction Models", fontsize=12, fontweight="bold")
    ax.set_xlabel("Mean Predicted Probability")
    ax.set_ylabel("Fraction of Positives")
    ax.legend(loc="upper left", fontsize=9)
    ax.grid(alpha=0.25)
    plt.tight_layout()
    fig.savefig(REPORTS_DIR / "calibration_curves.png")
    plt.close(fig)

    # Sort ML models by ROC-AUC descending, determine best by (recall + roc_auc)
    ml_only = [r for r in all_results if r["is_ml"]]
    best_model = max(ml_only, key=lambda r: (r["test_tuned"]["recall"] + r["test_tuned"]["roc_auc"]))
    best_model_name = best_model["model"]

    # Mark active model in its metadata.json
    for r in ml_only:
        meta_path = MODELS_DIR / r["model"] / "metadata.json"
        with open(meta_path, "r", encoding="utf-8") as f:
            m = json.load(f)
        m["is_active"] = (r["model"] == best_model_name)
        with open(meta_path, "w", encoding="utf-8") as f:
            json.dump(m, f, indent=2)

    # Save JSON report
    comparison_payload = {
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "best_model": best_model_name,
        "selection_criterion": "Highest (Recall + ROC-AUC) on held-out test set at CV-tuned threshold",
        "models": sorted(all_results, key=lambda r: r["test_tuned"]["roc_auc"], reverse=True),
    }
    with open(REPORTS_DIR / "model_comparison.json", "w", encoding="utf-8") as f:
        json.dump(comparison_payload, f, indent=2)

    # Save CSV report (flat rows for CV, Test@0.5, Test@Tuned)
    csv_rows = []
    for r in comparison_payload["models"]:
        for split_name, metrics_dict in [
            ("5-Fold CV (Mean)", {k: v["mean"] for k, v in r["cv"].items()}),
            ("Test @ 0.50", r["test_default"]),
            (f"Test @ Tuned ({r['tuned_threshold']})", r["test_tuned"]),
        ]:
            row = {
                "model": r["model"],
                "display_name": r["display_name"],
                "split": split_name,
                "threshold": r["tuned_threshold"] if "Tuned" in split_name else 0.5,
                "is_best": r["model"] == best_model_name,
                **metrics_dict,
            }
            csv_rows.append(row)
    pd.DataFrame(csv_rows).to_csv(REPORTS_DIR / "model_comparison.csv", index=False)

    # Save Markdown table
    md_lines = [
        "# NeuroGuard — 5-Model Comparison Report",
        "",
        f"**Best Model (Recall + ROC-AUC):** `{best_model['display_name']}` (`{best_model_name}`)",
        "",
        "## Held-Out Test Set Performance (Tuned Threshold)",
        "",
        "| Model | Threshold | Acc | Bal Acc | Precision | Recall | Specificity | F1 | F2 | ROC-AUC | PR-AUC | MCC | Kappa | Brier | Log Loss | TN / FP / FN / TP |",
        "|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|:---:|",
    ]
    for r in comparison_payload["models"]:
        t = r["test_tuned"]
        star = " ★" if r["model"] == best_model_name else ""
        md_lines.append(
            f"| {r['display_name']}{star} | {r['tuned_threshold']:.2f} | {t['accuracy']:.4f} | {t['balanced_accuracy']:.4f} | "
            f"{t['precision']:.4f} | {t['recall']:.4f} | {t['specificity']:.4f} | {t['f1']:.4f} | {t['f2']:.4f} | "
            f"{t['roc_auc']:.4f} | {t['pr_auc']:.4f} | {t['mcc']:.4f} | {t['kappa']:.4f} | {t['brier_score']:.4f} | {t['log_loss']:.4f} | "
            f"{t['tn']}/{t['fp']}/{t['fn']}/{t['tp']} |"
        )

    md_lines.extend([
        "",
        "## Held-Out Test Set Performance (Default Threshold 0.50)",
        "",
        "| Model | Acc | Precision | Recall | Specificity | F1 | F2 | ROC-AUC | PR-AUC | MCC |",
        "|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|",
    ])
    for r in comparison_payload["models"]:
        d = r["test_default"]
        md_lines.append(
            f"| {r['display_name']} | {d['accuracy']:.4f} | {d['precision']:.4f} | {d['recall']:.4f} | "
            f"{d['specificity']:.4f} | {d['f1']:.4f} | {d['f2']:.4f} | {d['roc_auc']:.4f} | {d['pr_auc']:.4f} | {d['mcc']:.4f} |"
        )

    md_lines.extend([
        "",
        "## 5-Fold Cross-Validation (Mean ± Std on Training Set)",
        "",
        "| Model | ROC-AUC | PR-AUC | Recall | Precision | F1 | F2 |",
        "|---|---|---|---|---|---|---|",
    ])
    for r in comparison_payload["models"]:
        c = r["cv"]
        md_lines.append(
            f"| {r['display_name']} | {c['roc_auc']['formatted']} | {c['pr_auc']['formatted']} | "
            f"{c['recall']['formatted']} | {c['precision']['formatted']} | {c['f1']['formatted']} | {c['f2']['formatted']} |"
        )

    with open(REPORTS_DIR / "model_comparison.md", "w", encoding="utf-8") as f:
        f.write("\n".join(md_lines) + "\n")

    with open(REPORTS_DIR / "training_log.txt", "w", encoding="utf-8") as f:
        f.write("\n".join(log_lines) + "\n")

    # Print final summary table sorted by ROC-AUC
    print("\n" + "=" * 115)
    print("FINAL MODEL COMPARISON (Sorted by Test ROC-AUC | ★ = Best by Recall + ROC-AUC)")
    print("=" * 115)
    header = f"{'Model':<34} {'Thresh':>6} {'Acc':>7} {'Prec':>7} {'Recall':>7} {'Spec':>7} {'F1':>7} {'F2':>7} {'ROC-AUC':>8} {'PR-AUC':>8} {'MCC':>7}"
    print(header)
    print("-" * 115)
    for r in comparison_payload["models"]:
        t = r["test_tuned"]
        tag = f"{r['display_name']} ★" if r["model"] == best_model_name else r["display_name"]
        print(
            f"{tag:<34} {r['tuned_threshold']:>6.2f} {t['accuracy']:>7.4f} {t['precision']:>7.4f} "
            f"{t['recall']:>7.4f} {t['specificity']:>7.4f} {t['f1']:>7.4f} {t['f2']:>7.4f} "
            f"{t['roc_auc']:>8.4f} {t['pr_auc']:>8.4f} {t['mcc']:>7.4f}"
        )
    print("=" * 115)
    print(f"Best Model (Recall + ROC-AUC): {best_model['display_name']} ({best_model_name})")


if __name__ == "__main__":
    main()
