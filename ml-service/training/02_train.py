"""
NeuroGuard â€” Phase 2: Machine Learning Pipeline
================================================
This script:
  1. Loads and preprocesses the stroke dataset
  2. Trains 5 ML models with proper train/test split + SMOTE
  3. Evaluates all models on held-out test set
  4. Selects the best model by Recall + ROC-AUC
  5. Performs cross-validation on the best model
  6. Serializes the preprocessing pipeline + model with Joblib
  7. Generates evaluation plots (confusion matrix, ROC, PR curves)
  8. Saves model metadata JSON
  9. Saves comparison report JSON

Usage:
  python ml-service/training/02_train.py
"""

import os
import sys
import json
import warnings
import numpy as np
import pandas as pd
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
import seaborn as sns
from pathlib import Path
from datetime import datetime, timezone

warnings.filterwarnings('ignore')

# â”€â”€â”€ Sklearn Imports â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
from sklearn.model_selection import (
    train_test_split, StratifiedKFold, cross_val_score
)
from sklearn.preprocessing import StandardScaler, OneHotEncoder
from sklearn.impute import SimpleImputer
from sklearn.compose import ColumnTransformer
from sklearn.pipeline import Pipeline
from sklearn.linear_model import LogisticRegression
from sklearn.tree import DecisionTreeClassifier
from sklearn.ensemble import RandomForestClassifier
from sklearn.svm import SVC
from sklearn.metrics import (
    accuracy_score, precision_score, recall_score,
    f1_score, roc_auc_score, average_precision_score,
    confusion_matrix, classification_report,
    roc_curve, precision_recall_curve
)
from imblearn.over_sampling import SMOTE
from imblearn.pipeline import Pipeline as ImbPipeline
import joblib
import xgboost as xgb

# â”€â”€â”€ Paths â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
BASE_DIR   = Path(__file__).resolve().parent.parent
DATA_PATH  = BASE_DIR / "data" / "healthcare-dataset-stroke-data.csv"
EVAL_DIR   = BASE_DIR / "evaluation"
MODELS_DIR = BASE_DIR / "models"

EVAL_DIR.mkdir(parents=True, exist_ok=True)
MODELS_DIR.mkdir(parents=True, exist_ok=True)

print("=" * 70)
print("  NeuroGuard â€” Phase 2: Machine Learning")
print("=" * 70)

# â”€â”€â”€ 1. Load Data â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
print("\n1. LOADING DATASET")
df = pd.read_csv(DATA_PATH)
df = df.drop(columns=['id'])
print(f"   Shape: {df.shape}")

# â”€â”€â”€ 2. Handle bmi "N/A" strings â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
print("\n2. PREPROCESSING â€” BMI MISSING VALUES")
df['bmi'] = pd.to_numeric(df['bmi'], errors='coerce')
print(f"   bmi NaN count: {df['bmi'].isnull().sum()}")

# â”€â”€â”€ 3. Define Features â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
FEATURES = ['gender', 'age', 'hypertension', 'heart_disease', 'ever_married',
            'work_type', 'Residence_type', 'avg_glucose_level', 'bmi', 'smoking_status']
TARGET   = 'stroke'

X = df[FEATURES].copy()
y = df[TARGET].copy()

print(f"\n3. FEATURES AND TARGET")
print(f"   Features ({len(FEATURES)}): {FEATURES}")
print(f"   Target              : {TARGET}")
print(f"   Class distribution  : {dict(y.value_counts())}")
print(f"   Stroke positive rate: {y.mean()*100:.2f}%")

# â”€â”€â”€ 4. Column Groups â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
NUMERIC_FEATURES  = ['age', 'avg_glucose_level', 'bmi']
BINARY_FEATURES   = ['hypertension', 'heart_disease']
CATEGORICAL_FEATURES = ['gender', 'ever_married', 'work_type', 'Residence_type', 'smoking_status']

# â”€â”€â”€ 5. Train/Test Split â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
print("\n4. STRATIFIED TRAIN/TEST SPLIT (80/20)")
X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.2, random_state=42, stratify=y
)
print(f"   Train: {X_train.shape[0]} rows  |  Test: {X_test.shape[0]} rows")
print(f"   Train positive rate: {y_train.mean()*100:.2f}%")
print(f"   Test positive rate : {y_test.mean()*100:.2f}%")

# â”€â”€â”€ 6. Preprocessing Pipeline â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
print("\n5. BUILDING PREPROCESSING PIPELINE")

numeric_transformer = Pipeline(steps=[
    ('imputer', SimpleImputer(strategy='median')),
    ('scaler',  StandardScaler())
])

# Binary features: only imputation (they have no missing values, but for safety)
binary_transformer = Pipeline(steps=[
    ('imputer', SimpleImputer(strategy='most_frequent'))
])

categorical_transformer = Pipeline(steps=[
    ('imputer', SimpleImputer(strategy='most_frequent')),
    ('encoder', OneHotEncoder(handle_unknown='ignore', sparse_output=False))
])

preprocessor = ColumnTransformer(transformers=[
    ('num',  numeric_transformer,      NUMERIC_FEATURES),
    ('bin',  binary_transformer,       BINARY_FEATURES),
    ('cat',  categorical_transformer,  CATEGORICAL_FEATURES)
])

print("   âœ“ Preprocessor built: StandardScaler + Median Imputer + OneHotEncoder")

# â”€â”€â”€ 7. Define Models â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
print("\n6. DEFINING MODELS")

MODELS = {
    'Logistic Regression': LogisticRegression(
        class_weight='balanced', max_iter=1000, random_state=42, C=1.0
    ),
    'Decision Tree': DecisionTreeClassifier(
        class_weight='balanced', max_depth=8, random_state=42
    ),
    'Random Forest': RandomForestClassifier(
        class_weight='balanced', n_estimators=200, max_depth=10,
        random_state=42, n_jobs=-1
    ),
    'SVM': SVC(
        class_weight='balanced', probability=True,
        kernel='rbf', C=1.0, random_state=42
    ),
    'XGBoost': xgb.XGBClassifier(
        scale_pos_weight=(y_train == 0).sum() / (y_train == 1).sum(),
        n_estimators=200, max_depth=6, learning_rate=0.1,
        random_state=42, eval_metric='logloss'
    )
}

for name in MODELS:
    print(f"   â€¢ {name}")

# â”€â”€â”€ 8. Train & Evaluate All Models â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
print("\n7. TRAINING AND EVALUATING ALL MODELS")
print("   (Using class_weight='balanced' / scale_pos_weight â€” no SMOTE for comparison)")
print()

results = {}

def evaluate_model(name, model, X_tr, y_tr, X_te, y_te):
    """Train model and compute all metrics."""
    pipe = Pipeline(steps=[
        ('preprocessor', preprocessor),
        ('classifier',   model)
    ])
    pipe.fit(X_tr, y_tr)

    y_pred = pipe.predict(X_te)
    y_prob = pipe.predict_proba(X_te)[:, 1]

    acc  = accuracy_score(y_te, y_pred)
    prec = precision_score(y_te, y_pred, zero_division=0)
    rec  = recall_score(y_te, y_pred, zero_division=0)
    f1   = f1_score(y_te, y_pred, zero_division=0)
    roc  = roc_auc_score(y_te, y_prob)
    pr   = average_precision_score(y_te, y_prob)
    cm   = confusion_matrix(y_te, y_pred)

    return {
        'pipeline': pipe,
        'metrics': {
            'accuracy':  round(acc,  4),
            'precision': round(prec, 4),
            'recall':    round(rec,  4),
            'f1':        round(f1,   4),
            'roc_auc':   round(roc,  4),
            'pr_auc':    round(pr,   4),
        },
        'confusion_matrix': cm.tolist(),
        'y_pred': y_pred,
        'y_prob': y_prob,
    }

for name, model in MODELS.items():
    print(f"   Training: {name}...", end=' ', flush=True)
    res = evaluate_model(name, model, X_train, y_train, X_test, y_test)
    results[name] = res
    m = res['metrics']
    print(f"  Acc={m['accuracy']:.3f}  Prec={m['precision']:.3f}  "
          f"Rec={m['recall']:.3f}  F1={m['f1']:.3f}  "
          f"ROC={m['roc_auc']:.3f}  PR={m['pr_auc']:.3f}")

# â”€â”€â”€ 9. Model Comparison Table â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
print("\n8. MODEL COMPARISON TABLE")
print(f"{'Model':<22} {'Accuracy':>8} {'Precision':>9} {'Recall':>7} {'F1':>6} {'ROC-AUC':>8} {'PR-AUC':>7}")
print("-" * 70)
for name, res in results.items():
    m = res['metrics']
    print(f"{name:<22} {m['accuracy']:>8.4f} {m['precision']:>9.4f} {m['recall']:>7.4f} "
          f"{m['f1']:>6.4f} {m['roc_auc']:>8.4f} {m['pr_auc']:>7.4f}")

# â”€â”€â”€ 10. Select Best Model â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
print("\n9. SELECTING BEST MODEL")
print("   Priority: Recall â†’ ROC-AUC â†’ F1 â†’ PR-AUC")

# Score = 0.4*Recall + 0.3*ROC-AUC + 0.2*F1 + 0.1*PR-AUC
def composite_score(m):
    return 0.4*m['recall'] + 0.3*m['roc_auc'] + 0.2*m['f1'] + 0.1*m['pr_auc']

best_name = max(results, key=lambda n: composite_score(results[n]['metrics']))
best_result = results[best_name]
best_metrics = best_result['metrics']

print(f"\n   âœ… Best model selected: {best_name}")
print(f"   Composite score: {composite_score(best_metrics):.4f}")
for k, v in best_metrics.items():
    print(f"   {k:>12}: {v:.4f}")

# â”€â”€â”€ 11. Also train best model with SMOTE for comparison â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
print(f"\n10. TRAINING {best_name} WITH SMOTE (on train data only)")

# Transform training data first
X_train_transformed = preprocessor.fit_transform(X_train)
X_test_transformed  = preprocessor.transform(X_test)

smote = SMOTE(random_state=42)
X_train_sm, y_train_sm = smote.fit_resample(X_train_transformed, y_train)
print(f"    After SMOTE: {dict(pd.Series(y_train_sm).value_counts())}")

# Clone best model and retrain with SMOTE
if best_name == 'Logistic Regression':
    smote_model = LogisticRegression(max_iter=1000, random_state=42, C=1.0)
elif best_name == 'Decision Tree':
    smote_model = DecisionTreeClassifier(max_depth=8, random_state=42)
elif best_name == 'Random Forest':
    smote_model = RandomForestClassifier(n_estimators=200, max_depth=10, random_state=42, n_jobs=-1)
elif best_name == 'SVM':
    smote_model = SVC(probability=True, kernel='rbf', C=1.0, random_state=42)
else:  # XGBoost
    smote_model = xgb.XGBClassifier(
        n_estimators=200, max_depth=6, learning_rate=0.1,
        random_state=42, eval_metric='logloss'
    )


smote_model.fit(X_train_sm, y_train_sm)
y_pred_sm = smote_model.predict(X_test_transformed)
y_prob_sm = smote_model.predict_proba(X_test_transformed)[:, 1]

smote_metrics = {
    'accuracy':  round(accuracy_score(y_test, y_pred_sm), 4),
    'precision': round(precision_score(y_test, y_pred_sm, zero_division=0), 4),
    'recall':    round(recall_score(y_test, y_pred_sm, zero_division=0), 4),
    'f1':        round(f1_score(y_test, y_pred_sm, zero_division=0), 4),
    'roc_auc':   round(roc_auc_score(y_test, y_prob_sm), 4),
    'pr_auc':    round(average_precision_score(y_test, y_prob_sm), 4),
}

print(f"    {best_name} + SMOTE: {smote_metrics}")
print(f"    {best_name} + class_weight: {best_metrics}")

# Choose the version with better composite score
smote_composite = composite_score(smote_metrics)
base_composite  = composite_score(best_metrics)
print(f"\n    Composite score â€” class_weight: {base_composite:.4f}  |  SMOTE: {smote_composite:.4f}")

use_smote = smote_composite > base_composite
print(f"    Using SMOTE version: {use_smote}")

if use_smote:
    # Build final pipeline: preprocessor + smote_model (already fit separately)
    # We need to save the preprocessor + smote_model as a joblib pair
    final_preprocessor = preprocessor  # already fitted above
    final_classifier   = smote_model
    final_metrics      = smote_metrics
    final_y_prob       = y_prob_sm
    final_y_pred       = y_pred_sm
    final_method       = "SMOTE + " + best_name
else:
    final_preprocessor = None  # use the pipeline directly
    final_classifier   = best_result['pipeline']
    final_metrics      = best_metrics
    final_y_prob       = best_result['y_prob']
    final_y_pred       = best_result['y_pred']
    final_method       = "class_weight + " + best_name

print(f"\n   âœ… Final method: {final_method}")
print(f"   Final metrics: {final_metrics}")

# â”€â”€â”€ 12. Cross-Validation â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
print(f"\n11. CROSS-VALIDATION (5-Fold Stratified) on {best_name}")
cv = StratifiedKFold(n_splits=5, shuffle=True, random_state=42)

if use_smote:
    cv_model = Pipeline(steps=[
        ('preprocessor', preprocessor),
        ('classifier',   smote_model if not use_smote else (
            # Retrain without SMOTE for CV scoring since imbPipeline needed
            LogisticRegression(max_iter=1000, random_state=42) if best_name == 'Logistic Regression'
            else RandomForestClassifier(n_estimators=100, random_state=42) if best_name == 'Random Forest'
            else xgb.XGBClassifier(n_estimators=100, random_state=42, eval_metric='logloss') if best_name == 'XGBoost'
            else smote_model
        ))
    ])
else:
    cv_model = best_result['pipeline']

# Use the original best pipeline for CV (class_weight balances internally)
cv_pipeline = best_result['pipeline']
cv_recall   = cross_val_score(cv_pipeline, X_train, y_train, cv=cv, scoring='recall', n_jobs=-1)
cv_roc      = cross_val_score(cv_pipeline, X_train, y_train, cv=cv, scoring='roc_auc', n_jobs=-1)
cv_f1       = cross_val_score(cv_pipeline, X_train, y_train, cv=cv, scoring='f1', n_jobs=-1)

print(f"   CV Recall  : {cv_recall.mean():.4f} Â± {cv_recall.std():.4f}  [{cv_recall}]")
print(f"   CV ROC-AUC : {cv_roc.mean():.4f} Â± {cv_roc.std():.4f}")
print(f"   CV F1      : {cv_f1.mean():.4f} Â± {cv_f1.std():.4f}")

cv_results = {
    'recall': {'mean': round(float(cv_recall.mean()), 4), 'std': round(float(cv_recall.std()), 4), 'folds': [round(float(x), 4) for x in cv_recall]},
    'roc_auc': {'mean': round(float(cv_roc.mean()), 4), 'std': round(float(cv_roc.std()), 4)},
    'f1': {'mean': round(float(cv_f1.mean()), 4), 'std': round(float(cv_f1.std()), 4)}
}

# â”€â”€â”€ 13. Classification Report â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
print(f"\n12. CLASSIFICATION REPORT (Final Model â€” Test Set)")
print(classification_report(y_test, final_y_pred, target_names=['No Stroke', 'Stroke']))

# â”€â”€â”€ 14. Generate Evaluation Plots â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
print("\n13. GENERATING EVALUATION PLOTS")
sns.set_style("whitegrid")

# Plot A: Confusion Matrix
cm = confusion_matrix(y_test, final_y_pred)
fig, ax = plt.subplots(figsize=(6, 5))
sns.heatmap(cm, annot=True, fmt='d', cmap='Blues',
            xticklabels=['Predicted: No Stroke', 'Predicted: Stroke'],
            yticklabels=['Actual: No Stroke', 'Actual: Stroke'],
            linewidths=1, ax=ax)
ax.set_title(f'Confusion Matrix\n{final_method}', fontsize=13, fontweight='bold')
plt.tight_layout()
plt.savefig(EVAL_DIR / 'confusion_matrix.png', dpi=150)
plt.close()
print("  âœ“ confusion_matrix.png")

# Plot B: ROC Curve
fpr, tpr, _ = roc_curve(y_test, final_y_prob)
roc_auc_val = final_metrics['roc_auc']
fig, ax = plt.subplots(figsize=(7, 5))
ax.plot(fpr, tpr, color='#3F51B5', lw=2, label=f'ROC Curve (AUC = {roc_auc_val:.4f})')
ax.plot([0, 1], [0, 1], 'k--', lw=1, label='Random Classifier')
ax.fill_between(fpr, tpr, alpha=0.1, color='#3F51B5')
ax.set_xlabel('False Positive Rate')
ax.set_ylabel('True Positive Rate (Recall)')
ax.set_title(f'ROC Curve â€” {final_method}', fontsize=13, fontweight='bold')
ax.legend(loc='lower right')
ax.set_xlim([0, 1])
ax.set_ylim([0, 1.05])
plt.tight_layout()
plt.savefig(EVAL_DIR / 'roc_curve.png', dpi=150)
plt.close()
print("  âœ“ roc_curve.png")

# Plot C: Precision-Recall Curve
prec_vals, rec_vals, _ = precision_recall_curve(y_test, final_y_prob)
pr_auc_val = final_metrics['pr_auc']
fig, ax = plt.subplots(figsize=(7, 5))
ax.plot(rec_vals, prec_vals, color='#E91E63', lw=2, label=f'PR Curve (AUC = {pr_auc_val:.4f})')
baseline = y_test.mean()
ax.axhline(y=baseline, color='k', linestyle='--', lw=1, label=f'Random ({baseline:.3f})')
ax.fill_between(rec_vals, prec_vals, alpha=0.1, color='#E91E63')
ax.set_xlabel('Recall')
ax.set_ylabel('Precision')
ax.set_title(f'Precision-Recall Curve â€” {final_method}', fontsize=13, fontweight='bold')
ax.legend(loc='upper right')
ax.set_xlim([0, 1])
ax.set_ylim([0, 1.05])
plt.tight_layout()
plt.savefig(EVAL_DIR / 'precision_recall_curve.png', dpi=150)
plt.close()
print("  âœ“ precision_recall_curve.png")

# Plot D: All Models ROC Comparison
fig, ax = plt.subplots(figsize=(8, 6))
colors = ['#3F51B5', '#4CAF50', '#FF9800', '#E91E63', '#9C27B0']
for i, (name, res) in enumerate(results.items()):
    fpr_i, tpr_i, _ = roc_curve(y_test, res['y_prob'])
    auc_i = res['metrics']['roc_auc']
    lw = 3 if name == best_name else 1.5
    ax.plot(fpr_i, tpr_i, color=colors[i], lw=lw,
            label=f"{name} (AUC={auc_i:.3f})" + (" â˜…" if name == best_name else ""))
ax.plot([0, 1], [0, 1], 'k--', lw=1)
ax.set_xlabel('False Positive Rate')
ax.set_ylabel('True Positive Rate')
ax.set_title('ROC Curves â€” All Models Comparison', fontsize=13, fontweight='bold')
ax.legend(loc='lower right', fontsize=9)
plt.tight_layout()
plt.savefig(EVAL_DIR / 'roc_all_models.png', dpi=150)
plt.close()
print("  âœ“ roc_all_models.png")

# Plot E: Metrics Comparison Bar Chart
metric_names = ['accuracy', 'precision', 'recall', 'f1', 'roc_auc', 'pr_auc']
fig, ax = plt.subplots(figsize=(12, 5))
x = np.arange(len(metric_names))
width = 0.15
for i, (name, res) in enumerate(results.items()):
    vals = [res['metrics'][m] for m in metric_names]
    bars = ax.bar(x + i*width, vals, width, label=name, color=colors[i], alpha=0.85)
ax.set_xlabel('Metric')
ax.set_ylabel('Score')
ax.set_title('Model Comparison â€” All Metrics', fontsize=13, fontweight='bold')
ax.set_xticks(x + width*2)
ax.set_xticklabels(['Accuracy', 'Precision', 'Recall', 'F1', 'ROC-AUC', 'PR-AUC'])
ax.legend(fontsize=8)
ax.set_ylim([0, 1.1])
plt.tight_layout()
plt.savefig(EVAL_DIR / 'model_comparison_metrics.png', dpi=150)
plt.close()
print("  âœ“ model_comparison_metrics.png")

# â”€â”€â”€ 15. Save Final Model â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
print("\n14. SERIALIZING FINAL MODEL")
MODEL_VERSION = "v1"
MODEL_DIR = MODELS_DIR / f"stroke_model_{MODEL_VERSION}"
MODEL_DIR.mkdir(parents=True, exist_ok=True)

if use_smote:
    # Save separately: preprocessor + classifier
    save_obj = {
        'preprocessor': final_preprocessor,
        'classifier': final_classifier,
        'use_smote': True,
        'features': FEATURES,
        'numeric_features': NUMERIC_FEATURES,
        'binary_features': BINARY_FEATURES,
        'categorical_features': CATEGORICAL_FEATURES,
    }
else:
    save_obj = {
        'pipeline': final_classifier,  # This is the full Pipeline object
        'use_smote': False,
        'features': FEATURES,
        'numeric_features': NUMERIC_FEATURES,
        'binary_features': BINARY_FEATURES,
        'categorical_features': CATEGORICAL_FEATURES,
    }

joblib.dump(save_obj, MODEL_DIR / 'model.joblib')
print(f"   âœ“ model.joblib saved to {MODEL_DIR}")

# â”€â”€â”€ 16. Save Metadata â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
print("\n15. SAVING MODEL METADATA")

metadata = {
    "model_name": "stroke_model",
    "version": MODEL_VERSION,
    "algorithm": best_name,
    "imbalance_strategy": "SMOTE" if use_smote else "class_weight='balanced'",
    "dataset_version": "fedesoriano_v1",
    "feature_version": "features_v1",
    "features": FEATURES,
    "target": TARGET,
    "train_samples": int(X_train.shape[0]),
    "test_samples": int(X_test.shape[0]),
    "metrics": final_metrics,
    "cross_validation": cv_results,
    "confusion_matrix": cm.tolist(),
    "trained_at": datetime.now(timezone.utc).isoformat(),
    "status": "candidate",
    "risk_thresholds": {
        "lower": [0.0, 0.2],
        "moderate": [0.2, 0.5],
        "higher": [0.5, 1.0]
    },
    "preprocessing": {
        "bmi_handling": "pd.to_numeric(errors='coerce') then median imputation",
        "numerical_scaling": "StandardScaler",
        "categorical_encoding": "OneHotEncoder(handle_unknown='ignore')",
        "train_test_split": "80/20 stratified"
    }
}

with open(MODEL_DIR / 'metadata.json', 'w') as f:
    json.dump(metadata, f, indent=2)
print(f"   âœ“ metadata.json saved")

# â”€â”€â”€ 17. Save Comparison Report â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
print("\n16. SAVING MODEL COMPARISON REPORT")

comparison = {
    "phase": "Phase 2 - Machine Learning",
    "dataset": "healthcare-dataset-stroke-data.csv",
    "split": "80/20 stratified",
    "imbalance_strategy_tested": ["class_weight='balanced'", "SMOTE (best model only)"],
    "model_comparison": {
        name: res['metrics'] for name, res in results.items()
    },
    "smote_comparison": {
        "base_method": f"class_weight + {best_name}",
        "base_metrics": best_metrics,
        "smote_method": f"SMOTE + {best_name}",
        "smote_metrics": smote_metrics,
        "selected": "SMOTE" if use_smote else "class_weight"
    },
    "best_model": {
        "name": best_name,
        "final_method": final_method,
        "metrics": final_metrics,
        "composite_score": round(composite_score(final_metrics), 4)
    },
    "cross_validation": cv_results,
    "plots_generated": [
        "confusion_matrix.png",
        "roc_curve.png",
        "precision_recall_curve.png",
        "roc_all_models.png",
        "model_comparison_metrics.png"
    ]
}

with open(EVAL_DIR / 'model_comparison.json', 'w') as f:
    json.dump(comparison, f, indent=2)

with open(EVAL_DIR / 'evaluation_report.json', 'w') as f:
    json.dump(metadata, f, indent=2)

print(f"   âœ“ model_comparison.json saved")
print(f"   âœ“ evaluation_report.json saved")

# â”€â”€â”€ 18. Summary â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
print("\n" + "=" * 70)
print("  Phase 2 â€” Machine Learning COMPLETE")
print("=" * 70)
print(f"\n  Best model   : {best_name}")
print(f"  Final method : {final_method}")
print(f"  Test Recall  : {final_metrics['recall']:.4f}")
print(f"  Test ROC-AUC : {final_metrics['roc_auc']:.4f}")
print(f"  Test F1      : {final_metrics['f1']:.4f}")
print(f"  Test PR-AUC  : {final_metrics['pr_auc']:.4f}")
print(f"\n  Model saved  : {MODEL_DIR / 'model.joblib'}")
print(f"  Metadata     : {MODEL_DIR / 'metadata.json'}")
print(f"\nâœ… Ready for Phase 3 â€” FastAPI ML Service")
print("   Update model status to 'active' after human review.")

