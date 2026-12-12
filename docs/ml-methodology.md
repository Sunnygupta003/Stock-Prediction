# NeuroGuard — ML Methodology Documentation

## Dataset

- **Name**: Healthcare Stroke Prediction Dataset
- **Source**: Fedesoriano / Kaggle
- **File**: `healthcare-dataset-stroke-data.csv`
- **Records**: 5,110 rows (1 header + 5,109 patients)
- **Target**: `stroke` (0 = no stroke, 1 = stroke)

### Columns
| Column | Type | Notes |
|---|---|---|
| id | Integer | REMOVED — not a feature |
| gender | Categorical | Male / Female / Other |
| age | Float | Numerical |
| hypertension | Binary | 0 / 1 |
| heart_disease | Binary | 0 / 1 |
| ever_married | Categorical | Yes / No |
| work_type | Categorical | Private / Self-employed / Govt_job / children / Never_worked |
| Residence_type | Categorical | Urban / Rural |
| avg_glucose_level | Float | Numerical |
| bmi | Float | Has missing "N/A" string values |
| smoking_status | Categorical | formerly smoked / never smoked / smokes / Unknown |
| stroke | Binary | TARGET (0 / 1) |

---

## Class Imbalance

Expected distribution (to be confirmed in Phase 1):
- stroke = 0 (no stroke): ~95.1%
- stroke = 1 (stroke): ~4.9%

This is a highly imbalanced dataset. Therefore:
- **Accuracy alone is misleading** (a model predicting "no stroke" for everyone achieves ~95% accuracy)
- **Recall** is the most important metric in this academic context (minimizing false negatives)
- **ROC-AUC** and **PR-AUC** are used for comprehensive evaluation

---

## Preprocessing Pipeline

### Step 1: Load Data
```python
df = pd.read_csv('healthcare-dataset-stroke-data.csv')
```

### Step 2: Drop `id`
```python
df = df.drop(columns=['id'])
```

### Step 3: Handle Missing BMI
BMI contains "N/A" strings (not NaN). Must convert and impute:
```python
df['bmi'] = pd.to_numeric(df['bmi'], errors='coerce')
# Imputation must be fit on TRAINING SET ONLY
# Strategy: median imputation (robust to outliers)
```

### Step 4: Encode Categorical Variables
Strategy: OneHotEncoder (for nominal) or OrdinalEncoder where appropriate
- gender → OneHot
- ever_married → Binary (Yes=1, No=0) or OneHot
- work_type → OneHot
- Residence_type → Binary (Urban=1, Rural=0) or OneHot
- smoking_status → OneHot

### Step 5: Scale Numerical Variables
- age → StandardScaler or MinMaxScaler
- avg_glucose_level → StandardScaler or MinMaxScaler
- bmi → StandardScaler or MinMaxScaler

### Step 6: Train/Test Split
```python
from sklearn.model_selection import train_test_split
X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.2, random_state=42, stratify=y
)
```

### Step 7: Apply SMOTE (Training Set Only)
```python
from imblearn.over_sampling import SMOTE
# ONLY applied after split — NEVER before
smote = SMOTE(random_state=42)
X_train_res, y_train_res = smote.fit_resample(X_train_transformed, y_train)
```

---

## Models to Train and Compare

| # | Model | Library |
|---|---|---|
| 1 | Logistic Regression | sklearn |
| 2 | Decision Tree | sklearn |
| 3 | Random Forest | sklearn |
| 4 | Support Vector Machine | sklearn |
| 5 | XGBoost | xgboost |

All models will be trained with `class_weight='balanced'` as an alternative to SMOTE, and results will be compared.

---

## Evaluation Metrics

| Metric | Description |
|---|---|
| Accuracy | Overall correctness |
| Precision | Of predicted positives, how many are true positives |
| Recall | Of actual positives, how many are detected (minimize false negatives) |
| F1-Score | Harmonic mean of Precision and Recall |
| ROC-AUC | Area under Receiver Operating Characteristic curve |
| PR-AUC | Area under Precision-Recall curve |
| Confusion Matrix | TP / TN / FP / FN breakdown |

**Priority**: Recall → ROC-AUC → F1 → PR-AUC

---

## Model Selection Criteria

1. Highest **Recall** to minimize false negatives (missing a high-risk case)
2. Acceptable **Precision** to avoid excessive false alarms
3. Strong **ROC-AUC** for overall discriminative ability
4. Strong **PR-AUC** for performance on the imbalanced positive class
5. Reasonable training time

The final model selection will be documented with actual evaluation numbers, not assumed.

---

## Cross-Validation

Stratified K-Fold cross-validation (k=5) will be used on the training set to confirm model stability.

---

## Hyperparameter Tuning

For the top-performing models, GridSearchCV or RandomizedSearchCV will be used.

---

## Model Serialization

The complete preprocessing pipeline + model will be saved as a Joblib pipeline:

```
ml-service/models/stroke_model_v1/
    model.joblib       → ColumnTransformer(preprocessor) + Classifier
    metadata.json      → version, algorithm, metrics, trained_at, status
```

The same pipeline used during training is used at inference time — preventing any preprocessing mismatch.

---

## Explainability — SHAP

After the final model is selected, SHAP will be used to generate feature contributions for each prediction:

```python
import shap
explainer = shap.TreeExplainer(model)  # or LinearExplainer for LR
shap_values = explainer.shap_values(X_input)
```

The SHAP values for each prediction will be:
1. Computed at inference time (FastAPI `/predict` endpoint)
2. Returned in the API response
3. Saved in `predictions.xlsx` as a JSON string
4. Displayed on the Result page as feature contribution bars

**Important**: SHAP values represent the model's reasoning — they do NOT imply medical causation.

---

## Risk Category Thresholds (Application-Defined)

These are configurable application-defined categories, NOT medically validated clinical thresholds:

| Category | Probability Range |
|---|---|
| Lower Predicted Risk | 0.0 – 0.2 |
| Moderate Predicted Risk | 0.2 – 0.5 |
| Higher Predicted Risk | 0.5 – 1.0 |

These thresholds may be adjusted based on the model's performance characteristics. They are clearly labeled as "Application-Defined Model Risk Categories".

---

## Model Versioning

| Field | Description |
|---|---|
| model_name | stroke_model |
| version | v1, v2, … |
| algorithm | e.g., XGBoost |
| dataset_version | fedesoriano_v1 |
| feature_version | features_v1 (10 features) |
| metrics | JSON string of all evaluation metrics |
| status | candidate → approved → active → retired |
| trained_at | ISO timestamp |

Status transitions require human approval. The prediction service always loads the model with `status = active`.

---

## Evaluation Artifacts

```
ml-service/evaluation/
├── model_comparison.json         → metrics table for all 5 models
├── evaluation_report.json        → final model detailed report
├── confusion_matrix.png          → confusion matrix plot
├── roc_curve.png                 → ROC curve
└── precision_recall_curve.png    → PR curve
```

All plots are generated from actual model evaluation — never fabricated.
