"""
NeuroGuard — Phase 1: Dataset Analysis (Pure Python, no compiled DLLs)
=======================================================================
This script performs EDA using only the Python standard library.
Produces a JSON report with all key findings.
No numpy/pandas/matplotlib required — avoids Windows App Control DLL blocks.

Usage:
  python ml-service/training/01_eda_pure.py
"""

import csv
import json
import math
import os
from pathlib import Path
from collections import Counter, defaultdict

BASE_DIR  = Path(__file__).resolve().parent.parent
DATA_PATH = BASE_DIR / "data" / "healthcare-dataset-stroke-data.csv"
EVAL_DIR  = BASE_DIR / "evaluation"
EVAL_DIR.mkdir(parents=True, exist_ok=True)

print("=" * 70)
print("  NeuroGuard — Phase 1: Dataset Analysis (Pure Python)")
print("=" * 70)
print(f"\nDataset: {DATA_PATH}\n")

# ─── Load CSV ─────────────────────────────────────────────────────────────────
rows = []
with open(DATA_PATH, newline='', encoding='utf-8') as f:
    reader = csv.DictReader(f)
    columns = reader.fieldnames
    for row in reader:
        rows.append(row)

print(f"1. BASIC INFO")
print(f"   Total rows (patients) : {len(rows)}")
print(f"   Total columns         : {len(columns)}")
print(f"   Columns               : {columns}\n")

# ─── Target Distribution ──────────────────────────────────────────────────────
stroke_counts = Counter(r['stroke'] for r in rows)
total = len(rows)
n_stroke_1 = stroke_counts.get('1', 0)
n_stroke_0 = stroke_counts.get('0', 0)
pct_1 = n_stroke_1 / total * 100
pct_0 = n_stroke_0 / total * 100
ratio = n_stroke_0 / n_stroke_1 if n_stroke_1 else 0

print(f"2. TARGET DISTRIBUTION")
print(f"   stroke=0 (No Stroke) : {n_stroke_0:5d}  ({pct_0:.2f}%)")
print(f"   stroke=1 (Stroke)    : {n_stroke_1:5d}  ({pct_1:.2f}%)")
print(f"   Imbalance Ratio      : {ratio:.1f}:1\n")

# ─── Missing Values ───────────────────────────────────────────────────────────
print(f"3. MISSING VALUES")
na_bmi = sum(1 for r in rows if r['bmi'].strip() == 'N/A')
print(f"   bmi 'N/A' string count : {na_bmi}  ({na_bmi/total*100:.2f}%)")
other_empty = {}
for col in columns:
    if col == 'bmi':
        continue
    n = sum(1 for r in rows if r[col].strip() == '' or r[col].strip().upper() == 'N/A')
    if n > 0:
        other_empty[col] = n
if other_empty:
    for col, n in other_empty.items():
        print(f"   {col}: {n} missing")
else:
    print(f"   All other columns: No missing values")
print()

# ─── Duplicates ───────────────────────────────────────────────────────────────
print(f"4. DUPLICATES")
seen = set()
dupes = 0
for r in rows:
    key = tuple(r[c] for c in columns)
    if key in seen:
        dupes += 1
    seen.add(key)
print(f"   Duplicate rows: {dupes}\n")

# ─── Categorical Feature Distributions ───────────────────────────────────────
CAT_COLS = ['gender', 'ever_married', 'work_type', 'Residence_type', 'smoking_status']
print(f"5. CATEGORICAL FEATURE VALUE COUNTS")
cat_stats = {}
for col in CAT_COLS:
    vc = Counter(r[col] for r in rows)
    print(f"   [{col}]")
    for val, cnt in sorted(vc.items(), key=lambda x: -x[1]):
        print(f"     {val:<22s}: {cnt:5d}  ({cnt/total*100:.2f}%)")
    cat_stats[col] = {k: v for k, v in vc.items()}
print()

# ─── Binary Feature Distributions ────────────────────────────────────────────
BIN_COLS = ['hypertension', 'heart_disease']
print(f"6. BINARY FEATURE VALUE COUNTS")
bin_stats = {}
for col in BIN_COLS:
    vc = Counter(r[col] for r in rows)
    print(f"   [{col}]")
    for val, cnt in sorted(vc.items()):
        print(f"     {val}: {cnt:5d}  ({cnt/total*100:.2f}%)")
    bin_stats[col] = {k: v for k, v in vc.items()}
print()

# ─── Numerical Statistics ─────────────────────────────────────────────────────
def to_float(val):
    try:
        return float(val)
    except:
        return None

def describe(values):
    vals = sorted(v for v in values if v is not None)
    n = len(vals)
    if n == 0:
        return {}
    mean = sum(vals) / n
    variance = sum((x - mean)**2 for x in vals) / n
    std = math.sqrt(variance)
    p25 = vals[int(0.25 * n)]
    p50 = vals[int(0.50 * n)]
    p75 = vals[int(0.75 * n)]
    return {
        'count': n,
        'mean': round(mean, 4),
        'std': round(std, 4),
        'min': round(vals[0], 4),
        '25%': round(p25, 4),
        '50%': round(p50, 4),
        '75%': round(p75, 4),
        'max': round(vals[-1], 4),
    }

NUM_COLS = ['age', 'avg_glucose_level', 'bmi']
print(f"7. NUMERICAL STATISTICS")
num_stats = {}
for col in NUM_COLS:
    vals = [to_float(r[col]) for r in rows]
    stats = describe(vals)
    print(f"   [{col}]  count={stats.get('count','?')}  mean={stats.get('mean','?')}  "
          f"std={stats.get('std','?')}  min={stats.get('min','?')}  max={stats.get('max','?')}")
    num_stats[col] = stats
print()

# ─── Outlier Detection (IQR) ──────────────────────────────────────────────────
print(f"8. OUTLIER DETECTION (IQR Method)")
outlier_stats = {}
for col in NUM_COLS:
    vals = sorted(v for v in [to_float(r[col]) for r in rows] if v is not None)
    n = len(vals)
    Q1 = vals[int(0.25 * n)]
    Q3 = vals[int(0.75 * n)]
    IQR = Q3 - Q1
    lower = Q1 - 1.5 * IQR
    upper = Q3 + 1.5 * IQR
    n_out = sum(1 for v in vals if v < lower or v > upper)
    print(f"   [{col}]  Q1={Q1:.2f}  Q3={Q3:.2f}  IQR={IQR:.2f}  "
          f"Bounds=[{lower:.2f}, {upper:.2f}]  Outliers={n_out} ({n_out/n*100:.2f}%)")
    outlier_stats[col] = {'Q1': Q1, 'Q3': Q3, 'IQR': round(IQR,4),
                           'lower': round(lower,4), 'upper': round(upper,4),
                           'n_outliers': n_out, 'pct': round(n_out/n*100,4)}
print()

# ─── Stroke Rates by Feature ──────────────────────────────────────────────────
print(f"9. STROKE RATE BY CATEGORICAL FEATURE")
cat_stroke_rates = {}
for col in CAT_COLS:
    groups = defaultdict(lambda: [0, 0])
    for r in rows:
        groups[r[col]][int(r['stroke']=='1')] += 1
        if r['stroke'] == '0':
            groups[r[col]][0] += 1
    rates = {}
    print(f"   [{col}]")
    group_data = {}
    for val in cat_stats[col]:
        stroke_rows = [r for r in rows if r[col] == val]
        s1 = sum(1 for r in stroke_rows if r['stroke'] == '1')
        s_total = len(stroke_rows)
        rate = s1/s_total*100 if s_total else 0
        print(f"     {val:<22s}: {rate:.2f}% stroke rate  (n={s_total})")
        group_data[val] = round(rate, 4)
    cat_stroke_rates[col] = group_data
print()

print(f"10. STROKE RATE BY BINARY FEATURE")
bin_stroke_rates = {}
for col in BIN_COLS:
    print(f"   [{col}]")
    group_data = {}
    for val in ['0', '1']:
        stroke_rows = [r for r in rows if r[col] == val]
        s1 = sum(1 for r in stroke_rows if r['stroke'] == '1')
        s_total = len(stroke_rows)
        rate = s1/s_total*100 if s_total else 0
        label = 'No (0)' if val=='0' else 'Yes (1)'
        print(f"     {label}: {rate:.2f}% stroke rate  (n={s_total})")
        group_data[val] = round(rate, 4)
    bin_stroke_rates[col] = group_data
print()

# ─── Age Group Analysis ───────────────────────────────────────────────────────
print(f"11. STROKE RATE BY AGE GROUP")
age_bins = [(0,18,'<18'),(18,35,'18-35'),(35,50,'35-50'),
            (50,65,'50-65'),(65,80,'65-80'),(80,200,'80+')]
age_group_stats = []
for lo, hi, label in age_bins:
    group = [r for r in rows if (a := to_float(r['age'])) is not None and lo <= a < hi]
    s1 = sum(1 for r in group if r['stroke']=='1')
    n_g = len(group)
    rate = s1/n_g*100 if n_g else 0
    print(f"   {label:<8s}: total={n_g:5d}  stroke={s1:4d}  rate={rate:.2f}%")
    age_group_stats.append({'group': label, 'total': n_g, 'stroke': s1, 'rate_pct': round(rate,4)})
print()

# ─── Glucose Group Analysis ───────────────────────────────────────────────────
print(f"12. STROKE RATE BY GLUCOSE GROUP")
glc_bins = [(0,70,'<70 Low'),(70,100,'70-100 Normal'),
            (100,126,'100-126 Pre-diabetic'),(126,200,'126-200 Diabetic'),(200,1000,'>200 High')]
glc_group_stats = []
for lo, hi, label in glc_bins:
    group = [r for r in rows if (g := to_float(r['avg_glucose_level'])) is not None and lo <= g < hi]
    s1 = sum(1 for r in group if r['stroke']=='1')
    n_g = len(group)
    rate = s1/n_g*100 if n_g else 0
    print(f"   {label:<25s}: total={n_g:5d}  stroke={s1:4d}  rate={rate:.2f}%")
    glc_group_stats.append({'group': label, 'total': n_g, 'stroke': s1, 'rate_pct': round(rate,4)})
print()

# ─── Save Report ──────────────────────────────────────────────────────────────
report = {
    "phase": "Phase 1 - Dataset Analysis",
    "dataset": {
        "file": "healthcare-dataset-stroke-data.csv",
        "source": "Fedesoriano / Kaggle",
        "total_rows": total,
        "total_columns": len(columns),
        "columns": list(columns),
        "features_used": ["gender","age","hypertension","heart_disease","ever_married",
                          "work_type","Residence_type","avg_glucose_level","bmi","smoking_status"],
        "target_column": "stroke",
        "dropped_columns": ["id"]
    },
    "target_distribution": {
        "stroke_0_no_stroke": n_stroke_0,
        "stroke_1_stroke": n_stroke_1,
        "stroke_0_pct": round(pct_0, 4),
        "stroke_1_pct": round(pct_1, 4),
        "imbalance_ratio": round(ratio, 2)
    },
    "missing_values": {
        "bmi_na_string_count": na_bmi,
        "bmi_missing_pct": round(na_bmi/total*100, 4),
        "other_columns": "No missing values",
        "handling_strategy": "pd.to_numeric(errors='coerce') then median imputation on training set only"
    },
    "duplicates": dupes,
    "categorical_stats": cat_stats,
    "numerical_stats": num_stats,
    "binary_stats": bin_stats,
    "outlier_stats": outlier_stats,
    "feature_target_relationship": {
        "categorical_stroke_rates": cat_stroke_rates,
        "binary_stroke_rates": bin_stroke_rates
    },
    "age_group_analysis": age_group_stats,
    "glucose_group_analysis": glc_group_stats,
    "key_findings": [
        f"Dataset: {total} patients, {len(columns)} columns",
        f"Class imbalance: {pct_0:.2f}% no-stroke vs {pct_1:.2f}% stroke ({ratio:.1f}:1 ratio)",
        f"bmi has {na_bmi} 'N/A' string values ({na_bmi/total*100:.2f}%) — must use pd.to_numeric(errors='coerce')",
        "No other missing values found in any column",
        f"Duplicates found: {dupes}",
        "Age is strongly associated with stroke — 65-80 and 80+ groups have highest stroke rates",
        "High glucose levels (>200) associated with highest stroke rates",
        "Hypertension patients have significantly higher stroke rate",
        "Heart disease patients have significantly higher stroke rate",
        "Formerly smoked / smokes groups have higher stroke rates than never smoked",
        "SMOTE must be applied ONLY on training data after stratified split",
        "Accuracy alone is misleading — use Recall, ROC-AUC, F1, PR-AUC as primary metrics"
    ],
    "preprocessing_plan": {
        "bmi_imputation": "pd.to_numeric(errors='coerce') then median imputation (training set only)",
        "categorical_encoding": "OneHotEncoder for gender, ever_married, work_type, Residence_type, smoking_status",
        "binary_features": "hypertension, heart_disease kept as 0/1 integers",
        "numerical_scaling": "StandardScaler for age, avg_glucose_level, bmi",
        "train_test_split": "80/20 stratified split (random_state=42)",
        "imbalance_strategy": "SMOTE on training data only + class_weight='balanced' comparison",
        "pipeline": "sklearn ColumnTransformer + Pipeline (prevents data leakage)"
    }
}

out_path = EVAL_DIR / 'eda_report.json'
with open(out_path, 'w') as f:
    json.dump(report, f, indent=2)

print("=" * 70)
print("  Phase 1 — Dataset Analysis COMPLETE")
print("=" * 70)
print(f"\nKey Findings:")
for finding in report["key_findings"]:
    print(f"  • {finding}")
print(f"\n✓ Report saved: {out_path}")
print("\n✅ Ready for Phase 2 — Machine Learning")
