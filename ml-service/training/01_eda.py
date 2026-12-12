"""
NeuroGuard — Phase 1: Dataset Analysis (EDA)
=============================================
This script performs a thorough exploratory data analysis (EDA) of the
Healthcare Stroke Prediction Dataset.

Output:
  - Prints a detailed analysis report to console
  - Saves analysis to: ml-service/evaluation/eda_report.json
  - Saves plots to:    ml-service/evaluation/eda_plots/

Usage:
  python ml-service/training/01_eda.py
"""

import os
import sys
import json
import warnings
import numpy as np
import pandas as pd
import matplotlib
matplotlib.use('Agg')  # Non-interactive backend for file saving
import matplotlib.pyplot as plt
import seaborn as sns
from pathlib import Path

warnings.filterwarnings('ignore')

# ─── Paths ────────────────────────────────────────────────────────────────────
BASE_DIR   = Path(__file__).resolve().parent.parent
DATA_PATH  = BASE_DIR / "data" / "healthcare-dataset-stroke-data.csv"
EVAL_DIR   = BASE_DIR / "evaluation"
PLOTS_DIR  = EVAL_DIR / "eda_plots"

EVAL_DIR.mkdir(parents=True, exist_ok=True)
PLOTS_DIR.mkdir(parents=True, exist_ok=True)

print("=" * 70)
print("  NeuroGuard — Phase 1: Dataset Analysis")
print("=" * 70)
print(f"\nDataset path : {DATA_PATH}")
print(f"Plots output : {PLOTS_DIR}")
print(f"Report output: {EVAL_DIR / 'eda_report.json'}\n")

# ─── 1. Load Dataset ──────────────────────────────────────────────────────────
print("─" * 70)
print("1. LOADING DATASET")
print("─" * 70)

df_raw = pd.read_csv(DATA_PATH)
print(f"  Shape (rows × cols) : {df_raw.shape}")
print(f"  Columns             : {list(df_raw.columns)}\n")

# ─── 2. Basic Info ────────────────────────────────────────────────────────────
print("─" * 70)
print("2. COLUMN TYPES & SAMPLE VALUES")
print("─" * 70)
print(df_raw.dtypes.to_string())
print()
print("First 5 rows:")
print(df_raw.head().to_string())
print()

# ─── 3. Drop 'id' column ─────────────────────────────────────────────────────
df = df_raw.drop(columns=['id'])
print(f"  → Dropped 'id' column. Working shape: {df.shape}\n")

# ─── 4. Target Distribution ──────────────────────────────────────────────────
print("─" * 70)
print("3. TARGET DISTRIBUTION (stroke)")
print("─" * 70)
target_counts = df['stroke'].value_counts()
target_pct    = df['stroke'].value_counts(normalize=True) * 100
print(f"  stroke=0 (No Stroke) : {target_counts[0]:5d}  ({target_pct[0]:.2f}%)")
print(f"  stroke=1 (Stroke)    : {target_counts[1]:5d}  ({target_pct[1]:.2f}%)")
print(f"  Class Imbalance Ratio: {target_counts[0]/target_counts[1]:.1f}:1\n")

# ─── 5. Missing Values ────────────────────────────────────────────────────────
print("─" * 70)
print("4. MISSING VALUES")
print("─" * 70)

# bmi uses "N/A" strings, not NaN
df_check = df.copy()
df_check['bmi'] = pd.to_numeric(df_check['bmi'], errors='coerce')

missing = df_check.isnull().sum()
missing_pct = (df_check.isnull().sum() / len(df_check)) * 100
missing_df = pd.DataFrame({'count': missing, 'percentage': missing_pct})
missing_df = missing_df[missing_df['count'] > 0]

if missing_df.empty:
    print("  No standard NaN missing values found.")
else:
    print(missing_df.to_string())

# Check for "N/A" strings in bmi specifically
na_bmi_string = (df['bmi'] == 'N/A').sum()
na_bmi_numeric = df_check['bmi'].isnull().sum()
print(f"\n  bmi 'N/A' string count : {na_bmi_string}")
print(f"  bmi NaN after coerce   : {na_bmi_numeric}")
print(f"  bmi missing %          : {(na_bmi_numeric/len(df))*100:.2f}%\n")

# ─── 6. Duplicates ───────────────────────────────────────────────────────────
print("─" * 70)
print("5. DUPLICATE ROWS")
print("─" * 70)
dupes = df.duplicated().sum()
print(f"  Duplicate rows: {dupes}\n")

# ─── 7. Categorical Feature Analysis ─────────────────────────────────────────
print("─" * 70)
print("6. CATEGORICAL FEATURE VALUE COUNTS")
print("─" * 70)
CAT_COLS = ['gender', 'ever_married', 'work_type', 'Residence_type', 'smoking_status']

cat_stats = {}
for col in CAT_COLS:
    vc = df[col].value_counts()
    print(f"\n  [{col}]")
    for val, cnt in vc.items():
        pct = cnt / len(df) * 100
        print(f"    {val:<20s}: {cnt:5d}  ({pct:.2f}%)")
    cat_stats[col] = {str(k): int(v) for k, v in vc.items()}

# ─── 8. Numerical Feature Statistics ─────────────────────────────────────────
print("\n")
print("─" * 70)
print("7. NUMERICAL FEATURE STATISTICS")
print("─" * 70)

# Use coerced dataframe for numerics
df_num = df_check.copy()
NUM_COLS = ['age', 'avg_glucose_level', 'bmi']
num_stats = {}
for col in NUM_COLS:
    stats = df_num[col].describe()
    print(f"\n  [{col}]")
    for k, v in stats.items():
        print(f"    {k:<10s}: {v:.4f}")
    num_stats[col] = {k: round(float(v), 4) for k, v in stats.items()}

BIN_COLS = ['hypertension', 'heart_disease']
bin_stats = {}
for col in BIN_COLS:
    vc = df[col].value_counts()
    print(f"\n  [{col}]  (binary)")
    for val, cnt in vc.items():
        pct = cnt / len(df) * 100
        print(f"    {val}: {cnt:5d}  ({pct:.2f}%)")
    bin_stats[col] = {str(k): int(v) for k, v in vc.items()}

# ─── 9. Outlier Detection (IQR) ───────────────────────────────────────────────
print("\n")
print("─" * 70)
print("8. OUTLIER DETECTION (IQR Method)")
print("─" * 70)
outlier_stats = {}
for col in NUM_COLS:
    Q1  = df_num[col].quantile(0.25)
    Q3  = df_num[col].quantile(0.75)
    IQR = Q3 - Q1
    lower = Q1 - 1.5 * IQR
    upper = Q3 + 1.5 * IQR
    n_out = ((df_num[col] < lower) | (df_num[col] > upper)).sum()
    pct_out = n_out / len(df_num) * 100
    print(f"  [{col}]  Q1={Q1:.2f}  Q3={Q3:.2f}  IQR={IQR:.2f}  "
          f"Bounds=[{lower:.2f}, {upper:.2f}]  Outliers={n_out} ({pct_out:.2f}%)")
    outlier_stats[col] = {
        'Q1': round(float(Q1), 4), 'Q3': round(float(Q3), 4),
        'IQR': round(float(IQR), 4),
        'lower_bound': round(float(lower), 4),
        'upper_bound': round(float(upper), 4),
        'n_outliers': int(n_out),
        'pct_outliers': round(float(pct_out), 4)
    }

# ─── 10. Feature-Target Correlations ─────────────────────────────────────────
print("\n")
print("─" * 70)
print("9. FEATURE-TARGET RELATIONSHIP")
print("─" * 70)

df_corr = df_num.copy()
df_corr['stroke'] = df['stroke']
for col in CAT_COLS:
    df_corr[col] = df[col]

# Stroke rate by categorical features
print("\n  Stroke rate by categorical feature:")
cat_stroke_rates = {}
for col in CAT_COLS:
    rates = df.groupby(col)['stroke'].mean().sort_values(ascending=False)
    print(f"\n  [{col}]")
    for val, rate in rates.items():
        print(f"    {str(val):<20s}: {rate*100:.2f}% stroke rate")
    cat_stroke_rates[col] = {str(k): round(float(v)*100, 4) for k, v in rates.items()}

# Stroke rate by binary features
print("\n  Stroke rate by binary feature:")
bin_stroke_rates = {}
for col in BIN_COLS:
    rates = df.groupby(col)['stroke'].mean()
    print(f"\n  [{col}]")
    for val, rate in rates.items():
        print(f"    {val}: {rate*100:.2f}% stroke rate")
    bin_stroke_rates[col] = {str(k): round(float(v)*100, 4) for k, v in rates.items()}

# Numeric correlation with target
print("\n  Pearson correlation with stroke:")
numeric_corr = {}
for col in NUM_COLS:
    corr = df_num[col].corr(df['stroke'])
    print(f"  [{col}]  r = {corr:.4f}")
    numeric_corr[col] = round(float(corr), 4)

# ─── 11. Age Group Analysis ───────────────────────────────────────────────────
print("\n")
print("─" * 70)
print("10. AGE GROUP ANALYSIS")
print("─" * 70)
df_num['age_group'] = pd.cut(df_num['age'],
    bins=[0, 18, 35, 50, 65, 80, 120],
    labels=['<18', '18-35', '35-50', '50-65', '65-80', '80+'])

age_stroke = df_num.groupby('age_group', observed=True)['stroke'].agg(['count', 'sum', 'mean'])
age_stroke.columns = ['total', 'stroke_cases', 'stroke_rate']
age_stroke['stroke_pct'] = (age_stroke['stroke_rate'] * 100).round(2)
print(age_stroke.to_string())
age_group_stats = age_stroke.reset_index().to_dict(orient='records')
for r in age_group_stats:
    for k in r:
        if isinstance(r[k], (np.integer,)):
            r[k] = int(r[k])
        elif isinstance(r[k], (np.floating,)):
            r[k] = float(r[k])
        elif hasattr(r[k], 'item'):
            r[k] = r[k].item()
        r[k] = str(r[k]) if not isinstance(r[k], (int, float)) else r[k]

# ─── 12. Glucose Group Analysis ───────────────────────────────────────────────
print("\n")
print("─" * 70)
print("11. GLUCOSE LEVEL GROUP ANALYSIS")
print("─" * 70)
df_num['glucose_group'] = pd.cut(df_num['avg_glucose_level'],
    bins=[0, 70, 100, 126, 200, 500],
    labels=['<70 (Low)', '70-100 (Normal)', '100-126 (Pre-diabetic)', '126-200 (Diabetic)', '>200 (High)'])

glc_stroke = df_num.groupby('glucose_group', observed=True)['stroke'].agg(['count', 'sum', 'mean'])
glc_stroke.columns = ['total', 'stroke_cases', 'stroke_rate']
glc_stroke['stroke_pct'] = (glc_stroke['stroke_rate'] * 100).round(2)
print(glc_stroke.to_string())

# ─── 13. Plots ────────────────────────────────────────────────────────────────
print("\n")
print("─" * 70)
print("12. GENERATING PLOTS")
print("─" * 70)

sns.set_style("whitegrid")
PALETTE = ['#2196F3', '#F44336']

# Plot 1: Target Distribution
fig, ax = plt.subplots(figsize=(6, 4))
target_counts.plot(kind='bar', ax=ax, color=PALETTE, edgecolor='white', width=0.5)
ax.set_title('Target Distribution: Stroke vs No Stroke', fontsize=14, fontweight='bold')
ax.set_xlabel('Stroke (0 = No, 1 = Yes)')
ax.set_ylabel('Count')
ax.set_xticklabels(['No Stroke (0)', 'Stroke (1)'], rotation=0)
for i, v in enumerate(target_counts):
    ax.text(i, v + 20, f'{v}\n({target_pct[i]:.1f}%)', ha='center', fontsize=10)
plt.tight_layout()
plt.savefig(PLOTS_DIR / 'target_distribution.png', dpi=150)
plt.close()
print("  ✓ target_distribution.png")

# Plot 2: Age Distribution by Stroke
fig, ax = plt.subplots(figsize=(8, 5))
df_num[df_num['stroke']==0]['age'].hist(ax=ax, bins=30, alpha=0.7, color='#2196F3', label='No Stroke')
df_num[df_num['stroke']==1]['age'].hist(ax=ax, bins=30, alpha=0.8, color='#F44336', label='Stroke')
ax.set_title('Age Distribution by Stroke Status', fontsize=14, fontweight='bold')
ax.set_xlabel('Age')
ax.set_ylabel('Count')
ax.legend()
plt.tight_layout()
plt.savefig(PLOTS_DIR / 'age_distribution_by_stroke.png', dpi=150)
plt.close()
print("  ✓ age_distribution_by_stroke.png")

# Plot 3: Glucose Distribution by Stroke
fig, ax = plt.subplots(figsize=(8, 5))
df_num[df_num['stroke']==0]['avg_glucose_level'].hist(ax=ax, bins=40, alpha=0.7, color='#2196F3', label='No Stroke')
df_num[df_num['stroke']==1]['avg_glucose_level'].hist(ax=ax, bins=40, alpha=0.8, color='#F44336', label='Stroke')
ax.set_title('Avg Glucose Level Distribution by Stroke Status', fontsize=14, fontweight='bold')
ax.set_xlabel('Average Glucose Level (mg/dL)')
ax.set_ylabel('Count')
ax.legend()
plt.tight_layout()
plt.savefig(PLOTS_DIR / 'glucose_distribution_by_stroke.png', dpi=150)
plt.close()
print("  ✓ glucose_distribution_by_stroke.png")

# Plot 4: BMI Distribution by Stroke
fig, ax = plt.subplots(figsize=(8, 5))
df_num[df_num['stroke']==0]['bmi'].dropna().hist(ax=ax, bins=40, alpha=0.7, color='#2196F3', label='No Stroke')
df_num[df_num['stroke']==1]['bmi'].dropna().hist(ax=ax, bins=40, alpha=0.8, color='#F44336', label='Stroke')
ax.set_title('BMI Distribution by Stroke Status', fontsize=14, fontweight='bold')
ax.set_xlabel('BMI')
ax.set_ylabel('Count')
ax.legend()
plt.tight_layout()
plt.savefig(PLOTS_DIR / 'bmi_distribution_by_stroke.png', dpi=150)
plt.close()
print("  ✓ bmi_distribution_by_stroke.png")

# Plot 5: Stroke Rate by Age Group
fig, ax = plt.subplots(figsize=(8, 5))
age_stroke['stroke_pct'].plot(kind='bar', ax=ax, color='#3F51B5', edgecolor='white')
ax.set_title('Stroke Rate (%) by Age Group', fontsize=14, fontweight='bold')
ax.set_xlabel('Age Group')
ax.set_ylabel('Stroke Rate (%)')
ax.set_xticklabels(ax.get_xticklabels(), rotation=30)
for i, v in enumerate(age_stroke['stroke_pct']):
    ax.text(i, v + 0.1, f'{v:.1f}%', ha='center', fontsize=9)
plt.tight_layout()
plt.savefig(PLOTS_DIR / 'stroke_rate_by_age_group.png', dpi=150)
plt.close()
print("  ✓ stroke_rate_by_age_group.png")

# Plot 6: Stroke Rate by Glucose Group
fig, ax = plt.subplots(figsize=(9, 5))
glc_stroke['stroke_pct'].plot(kind='bar', ax=ax, color='#E91E63', edgecolor='white')
ax.set_title('Stroke Rate (%) by Glucose Level Group', fontsize=14, fontweight='bold')
ax.set_xlabel('Glucose Group')
ax.set_ylabel('Stroke Rate (%)')
ax.set_xticklabels(ax.get_xticklabels(), rotation=30, ha='right')
for i, v in enumerate(glc_stroke['stroke_pct']):
    ax.text(i, v + 0.1, f'{v:.1f}%', ha='center', fontsize=9)
plt.tight_layout()
plt.savefig(PLOTS_DIR / 'stroke_rate_by_glucose_group.png', dpi=150)
plt.close()
print("  ✓ stroke_rate_by_glucose_group.png")

# Plot 7: Stroke Rate by Categorical Features
fig, axes = plt.subplots(2, 3, figsize=(16, 10))
axes = axes.flatten()
for i, col in enumerate(CAT_COLS):
    rates = df.groupby(col)['stroke'].mean() * 100
    rates.sort_values().plot(kind='barh', ax=axes[i], color='#009688', edgecolor='white')
    axes[i].set_title(f'Stroke Rate by {col}', fontweight='bold')
    axes[i].set_xlabel('Stroke Rate (%)')
    for j, v in enumerate(rates.sort_values()):
        axes[i].text(v + 0.1, j, f'{v:.1f}%', va='center', fontsize=8)
if len(CAT_COLS) < len(axes):
    for k in range(len(CAT_COLS), len(axes)):
        fig.delaxes(axes[k])
plt.suptitle('Stroke Rate by Categorical Features', fontsize=16, fontweight='bold')
plt.tight_layout()
plt.savefig(PLOTS_DIR / 'stroke_rate_by_categorical.png', dpi=150)
plt.close()
print("  ✓ stroke_rate_by_categorical.png")

# Plot 8: Correlation heatmap (numeric features only)
fig, ax = plt.subplots(figsize=(7, 5))
num_df_corr = df_num[['age', 'avg_glucose_level', 'bmi', 'hypertension', 'heart_disease', 'stroke']].copy()
num_df_corr['hypertension'] = df['hypertension']
num_df_corr['heart_disease'] = df['heart_disease']
corr_matrix = num_df_corr.corr()
sns.heatmap(corr_matrix, annot=True, fmt='.2f', cmap='coolwarm',
            square=True, linewidths=0.5, ax=ax)
ax.set_title('Correlation Heatmap (Numeric Features + Target)', fontsize=13, fontweight='bold')
plt.tight_layout()
plt.savefig(PLOTS_DIR / 'correlation_heatmap.png', dpi=150)
plt.close()
print("  ✓ correlation_heatmap.png")

# Plot 9: Hypertension & Heart Disease stroke rate
fig, axes = plt.subplots(1, 2, figsize=(10, 4))
for i, col in enumerate(BIN_COLS):
    rates = df.groupby(col)['stroke'].mean() * 100
    rates.plot(kind='bar', ax=axes[i], color=['#4CAF50', '#F44336'], edgecolor='white')
    axes[i].set_title(f'Stroke Rate by {col}', fontweight='bold')
    axes[i].set_xlabel(col)
    axes[i].set_ylabel('Stroke Rate (%)')
    axes[i].set_xticklabels(['No (0)', 'Yes (1)'], rotation=0)
    for j, v in enumerate(rates):
        axes[i].text(j, v + 0.1, f'{v:.1f}%', ha='center', fontsize=10)
plt.tight_layout()
plt.savefig(PLOTS_DIR / 'stroke_rate_binary_features.png', dpi=150)
plt.close()
print("  ✓ stroke_rate_binary_features.png")

# ─── 14. Save Report JSON ─────────────────────────────────────────────────────
print("\n")
print("─" * 70)
print("13. SAVING EDA REPORT")
print("─" * 70)

report = {
    "phase": "Phase 1 - Dataset Analysis",
    "dataset": {
        "file": "healthcare-dataset-stroke-data.csv",
        "source": "Fedesoriano / Kaggle",
        "total_rows": int(df_raw.shape[0]),
        "total_columns": int(df_raw.shape[1]),
        "columns": list(df_raw.columns),
        "features_used": ["gender", "age", "hypertension", "heart_disease",
                           "ever_married", "work_type", "Residence_type",
                           "avg_glucose_level", "bmi", "smoking_status"],
        "target_column": "stroke",
        "dropped_columns": ["id"]
    },
    "target_distribution": {
        "stroke_0_no_stroke": int(target_counts[0]),
        "stroke_1_stroke": int(target_counts[1]),
        "stroke_0_pct": round(float(target_pct[0]), 4),
        "stroke_1_pct": round(float(target_pct[1]), 4),
        "imbalance_ratio": round(float(target_counts[0] / target_counts[1]), 2)
    },
    "missing_values": {
        "bmi_na_string_count": int(na_bmi_string),
        "bmi_nan_after_coerce": int(na_bmi_numeric),
        "bmi_missing_pct": round(float((na_bmi_numeric / len(df)) * 100), 4),
        "other_columns": "No missing values in other columns",
        "handling_strategy": "pd.to_numeric(errors='coerce') then median imputation on training set only"
    },
    "duplicates": int(dupes),
    "categorical_stats": cat_stats,
    "numerical_stats": num_stats,
    "binary_stats": bin_stats,
    "outlier_stats": outlier_stats,
    "feature_target_correlation": {
        "numerical_pearson_r": numeric_corr,
        "categorical_stroke_rates": cat_stroke_rates,
        "binary_stroke_rates": bin_stroke_rates
    },
    "key_findings": [
        "Dataset is HIGHLY IMBALANCED: 95.13% no-stroke vs 4.87% stroke",
        "bmi column has N/A strings (not NaN) in ~3.93% of rows - must use pd.to_numeric(errors='coerce')",
        "Age is the strongest numerical predictor (Pearson r with stroke)",
        "avg_glucose_level shows moderate correlation with stroke",
        "Stroke rate increases sharply with age (65+ group has highest rate)",
        "High glucose levels (>200) associated with higher stroke rates",
        "Hypertension patients have higher stroke rate than non-hypertensive",
        "Heart disease patients have higher stroke rate",
        "Formerly smoked / smokes associated with higher stroke rates",
        "No duplicate rows found",
        "SMOTE must be applied ONLY on training data after stratified split"
    ],
    "preprocessing_plan": {
        "bmi_imputation": "Median imputation on training set only (SimpleImputer)",
        "categorical_encoding": "OneHotEncoder for gender, ever_married, work_type, Residence_type, smoking_status",
        "binary_features": "hypertension, heart_disease left as 0/1",
        "numerical_scaling": "StandardScaler for age, avg_glucose_level, bmi",
        "train_test_split": "80/20 stratified split",
        "imbalance_strategy": "SMOTE on training data only + class_weight comparison",
        "pipeline": "sklearn ColumnTransformer + Pipeline (prevents data leakage)"
    },
    "plots_generated": [
        "target_distribution.png",
        "age_distribution_by_stroke.png",
        "glucose_distribution_by_stroke.png",
        "bmi_distribution_by_stroke.png",
        "stroke_rate_by_age_group.png",
        "stroke_rate_by_glucose_group.png",
        "stroke_rate_by_categorical.png",
        "correlation_heatmap.png",
        "stroke_rate_binary_features.png"
    ]
}

with open(EVAL_DIR / 'eda_report.json', 'w') as f:
    json.dump(report, f, indent=2)

print(f"  ✓ eda_report.json saved\n")

print("=" * 70)
print("  Phase 1 — Dataset Analysis COMPLETE")
print("=" * 70)
print("\nKey Findings Summary:")
for finding in report["key_findings"]:
    print(f"  • {finding}")
print(f"\nAll plots saved to: {PLOTS_DIR}")
print(f"Report saved to  : {EVAL_DIR / 'eda_report.json'}")
print("\n✅ Ready for Phase 2 — Machine Learning")
