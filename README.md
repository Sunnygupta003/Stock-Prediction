# NeuroGuard — Comprehensive Project Documentation & Architecture Guide

> **Intelligent Brain Stroke Risk Assessment & Explainable Multi-Model AI System**  
> *A full-stack, patient-focused machine learning platform for stroke risk screening and explainable AI analysis.*

---

## ⚠️ Important Medical & Academic Disclaimer

**NeuroGuard is an academic prototype and educational tool developed for research and risk stratification demonstration.**
- The system produces an **estimated statistical probability of stroke risk**, NOT a definitive medical diagnosis.
- It does **not** replace a licensed medical professional or emergency diagnostic imaging (CT / MRI).
- **Emergency Notice**: If someone shows acute stroke signs (Face drooping, Arm weakness, Speech difficulty, Time to call — **F.A.S.T.**), immediately call emergency medical services (**112 / 911**).
- All predictions, feature attributions, and lifestyle recommendations are generated for educational, research, and preventive health awareness purposes.

---

## 📌 Executive Summary

**NeuroGuard** is an end-to-end healthcare technology platform designed to estimate stroke risk using structured clinical, metabolic, and lifestyle parameters from the **Fedesoriano Healthcare Stroke Prediction Dataset** (Kaggle, 5,110 rows; 5,109 after dropping the single `gender="Other"` row).

Key capabilities:
- **5-Model Multi-Algorithm Evaluation**: Trains and serves **5 ML models** (`LightGBM`, `Logistic Regression`, `XGBoost`, `SVM (RBF Kernel)`, and `Random Forest`) alongside a `DummyClassifier` (`most_frequent`) baseline.
- **Automatic Simultaneous Inference**: Every assessment automatically evaluates **all 5 models together** — the active best model (`LightGBM`, selected by highest `Recall + ROC-AUC`) provides the primary prediction and SHAP explanation, while all 5 models' predicted risk percentages and validated accuracies are displayed side by side on the Result page.
- **Zero Data Leakage & Imbalance Handling**: Uses `imblearn.Pipeline` so **SMOTE** oversampling runs strictly inside training folds during Stratified 5-Fold `GridSearchCV` and CV F2-score threshold tuning.
- **Hybrid Inference & Per-Model SHAP (XAI)**:
  - **Logistic Regression**: Pure-NumPy vectorized inference (`model_weights.json`) + `shap.LinearExplainer`.
  - **Random Forest, XGBoost, LightGBM**: `joblib` pipelines + `shap.TreeExplainer`.
  - **SVM (RBF Kernel)**: `joblib` pipeline + `shap.KernelExplainer` (50-sample background).
- **Patient-Only Full-Stack Architecture**: React 18 + Vite dark cyber-healthcare UI, Node.js/Express REST gateway with JWT auth, ExcelJS persistence with `FileMutex` concurrency locking, and Python FastAPI ML microservice.

---

## 🏛️ System Architecture

```
┌─────────────────────────────────────────────────────────────────────────┐
│                       CLIENT LAYER (Web Browser)                        │
│                                                                         │
│   React 18 + Vite SPA (http://localhost:3000)                           │
│   Lucide Icons | Recharts | Framer Motion | Context API Auth State      │
└────────────────────────────────────┬────────────────────────────────────┘
                                     │
                        HTTP / REST  │  JWT Bearer Token
                                     ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                    GATEWAY & ORCHESTRATION BACKEND                      │
│                       (Node.js + Express : 3001)                        │
│                                                                         │
│   ├── Middleware: JWT Auth, Input Validation, Centralized Error Handling│
│   ├── Controllers: Auth, User Profile, Patient, Assessment, Model Info  │
│   ├── Services: Password Hashing (bcrypt), Token Generation, ML Client  │
│   └── Excel Storage Layer (`backend/storage/`):                         │
│       ├── Promise-based FileMutex (concurrency-safe read/writes)        │
│       └── Workbooks: users, patients, profiles, assessments,            │
│           predictions, model_registry, counters, notifications,         │
│           password_resets                                               │
└────────────────────────────────────┬────────────────────────────────────┘
                                     │
                   HTTP REST Client  │  JSON Payload
                                     ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                         ML INFERENCE SERVICE                            │
│                        (Python FastAPI : 8000)                          │
│                                                                         │
│   ├── Simultaneous 5-Model Inference (`LightGBM` active default)        │
│   ├── Pure-NumPy Logistic Regression + Joblib Pipelines (RF/XGB/SVM/LGBM│
│   ├── Per-Model SHAP Feature Decomposition (Linear / Tree / Kernel)     │
│   ├── Risk Categorization (Lower, Moderate, Higher)                     │
│   └── OpenAPI / Swagger Documentation (/docs)                           │
└─────────────────────────────────────────────────────────────────────────┘
```

---

## 💻 Tech Stack & Dependencies

### 1. Frontend Client (`frontend/`)
- **Core**: React 18.3+, Vite 5.4+
- **Routing**: `react-router-dom` v6 (`ProtectedRoute`)
- **Styling**: Handcrafted Vanilla CSS Design System (`index.css`, `dashboard.css`) with CSS variables, dark/light theme support, and glassmorphism.
- **Visualizations & UI**: `lucide-react`, `recharts`, `framer-motion`, `jspdf`, `html2canvas`
- **HTTP Client**: Axios with JWT request/response interceptors (`services/api.js`)

### 2. Backend Orchestration Gateway (`backend/`)
- **Runtime**: Node.js 18+, Express.js 4.x
- **Security & Auth**: `jsonwebtoken` (JWT), `bcryptjs`, `helmet`, `cors`, `express-rate-limit`, `express-validator`
- **Persistence**: `exceljs` with `FileMutex` (`storage/mutex.js`) for atomic read-modify-write operations on `.xlsx` workbooks

### 3. Machine Learning Service (`ml-service/`)
- **API**: Python 3.10+, FastAPI, `uvicorn`, `pydantic`
- **ML & XAI Stack**: `scikit-learn`, `imbalanced-learn` (`SMOTE`), `xgboost`, `lightgbm`, `shap`, `joblib`, `numpy`, `pandas`, `matplotlib`, `seaborn`

---

## 🎨 Pages & User Flow

1. **Landing Page (`/`)**: Hero overview, How It Works flow, F.A.S.T. emergency stroke protocol, and FAQ.
2. **Authentication (`/patient/login`, `/patient/register`)**: JWT authentication supporting email or sequential Patient ID (`NG-P-000001`), plus password reset (`/forgot-password`, `/reset-password`).
3. **Patient Dashboard (`/patient/dashboard`)**: Welcome banner, Patient ID card, KPI summary cards, longitudinal risk trend chart, recent reports table, and model performance overview.
4. **4-Step Assessment Wizard (`/patient/assessment`)**:
   - Step 1: Demographics (`gender`, `age`, `ever_married`, `work_type`, `residence_type`)
   - Step 2: Biomarkers (`hypertension`, `heart_disease`, `avg_glucose_level`)
   - Step 3: Body Composition & Habits (`bmi` with interactive BMI calculator modal, `smoking_status`)
   - Step 4: Review & optional notes — submitting runs **all 5 ML models automatically**.
5. **Prediction Result & XAI Page (`/assessment/:id`)**:
   - Primary risk score & tier (`Lower`, `Moderate`, or `Higher Predicted Risk`)
   - **SHAP Feature Attribution Chart** (`SHAPChart.jsx`) showing positive and negative risk drivers
   - **Multi-Model Analysis & Model Accuracy Table** showing all 5 models' predicted risk %, risk tier, validated Accuracy, Recall, and ROC-AUC
   - Personalized lifestyle recommendations and printable/exportable report
6. **Assessment History (`/patient/reports`)**: Searchable/filterable log of all past assessments.
7. **Model Transparency & Benchmark Comparison (`/model-info`)**: Full 5-model comparison table (`Accuracy`, `Precision`, `Recall`, `Specificity`, `F1`, `ROC-AUC`, `PR-AUC`, `MCC`, `Threshold`) and interactive Confusion Matrix (`TN`, `FP`, `FN`, `TP`) per selected model.
8. **Profile (`/patient/profile`)**: Update demographics, change password, or delete account.

---

## 🤖 Machine Learning Pipeline & 5-Model Benchmark

### 1. Dataset & Preprocessing
- **Dataset**: `ml-service/data/healthcare-dataset-stroke-data.csv` (5,110 rows; 5,109 after dropping `id` and the single `gender="Other"` row; 249 positive stroke cases = **4.87%** prevalence; 201 `bmi` nulls).
- **Split**: Stratified 80/20 train/test split (`random_state=42`).
- **Preprocessing (`ColumnTransformer`)**:
  - `age`, `avg_glucose_level`, `bmi`: Median imputation + `StandardScaler`
  - `gender`, `ever_married`, `work_type`, `Residence_type`, `smoking_status`: Most-frequent imputation + `OneHotEncoder(handle_unknown="ignore")`
  - `hypertension`, `heart_disease`: `passthrough`
- **Imbalance & Tuning**: `imblearn.Pipeline` applies `SMOTE(random_state=42)` exclusively inside training folds during Stratified 5-Fold `GridSearchCV` (`scoring="roc_auc"`). Decision thresholds (`0.05–0.80`) are tuned on CV out-of-fold probabilities to maximize **F2 score**.

### 2. Held-Out Test Set Performance (Tuned Threshold)
*Sorted by Test ROC-AUC; ★ marks the active best model by `Recall + ROC-AUC` (`lightgbm`).*

| Model | Threshold | Acc | Bal Acc | Precision | Recall | Specificity | F1 | F2 | ROC-AUC | PR-AUC | MCC | Kappa | Brier | Log Loss | TN / FP / FN / TP |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|:---:|
| Logistic Regression | 0.54 | 0.7642 | 0.7812 | 0.1476 | 0.8000 | 0.7623 | 0.2492 | 0.4246 | 0.8402 | 0.2729 | 0.2748 | 0.1816 | 0.1728 | 0.5041 | 741/231/10/40 |
| **LightGBM ★ (Active)** | 0.36 | 0.6605 | 0.7361 | 0.1082 | 0.8200 | 0.6523 | 0.1911 | 0.3541 | 0.8243 | 0.1957 | 0.2109 | 0.1146 | 0.1321 | 0.3786 | 634/338/9/41 |
| XGBoost | 0.39 | 0.6800 | 0.7369 | 0.1120 | 0.8000 | 0.6739 | 0.1966 | 0.3591 | 0.8238 | 0.1939 | 0.2144 | 0.1211 | 0.1317 | 0.3779 | 655/317/10/40 |
| SVM (RBF Kernel) | 0.39 | 0.7055 | 0.7313 | 0.1162 | 0.7600 | 0.7027 | 0.2016 | 0.3605 | 0.8152 | 0.1878 | 0.2140 | 0.1275 | 0.1555 | 0.4447 | 683/289/12/38 |
| Random Forest | 0.24 | 0.6800 | 0.7559 | 0.1163 | 0.8400 | 0.6718 | 0.2044 | 0.3743 | 0.7926 | 0.1639 | 0.2310 | 0.1296 | 0.0859 | 0.2756 | 653/319/8/42 |
| Dummy Baseline (Most Frequent) | 0.50 | 0.9511 | 0.5000 | 0.0000 | 0.0000 | 1.0000 | 0.0000 | 0.0000 | 0.5000 | 0.0489 | 0.0000 | 0.0000 | 0.0489 | 1.6898 | 972/0/50/0 |

### 3. 5-Fold Cross-Validation (Mean ± Std on Training Set)

| Model | ROC-AUC | PR-AUC | Recall | Precision | F1 | F2 |
|---|---|---|---|---|---|---|
| Logistic Regression | 0.8357 ± 0.0238 | 0.1853 ± 0.0350 | 0.7738 ± 0.0419 | 0.1318 ± 0.0115 | 0.2251 ± 0.0184 | 0.3918 ± 0.0286 |
| LightGBM | 0.8046 ± 0.0394 | 0.1576 ± 0.0145 | 0.6232 ± 0.0702 | 0.1252 ± 0.0180 | 0.2085 ± 0.0289 | 0.3469 ± 0.0450 |
| XGBoost | 0.8060 ± 0.0404 | 0.1518 ± 0.0227 | 0.6281 ± 0.0783 | 0.1269 ± 0.0197 | 0.2111 ± 0.0317 | 0.3508 ± 0.0496 |
| SVM (RBF Kernel) | 0.8210 ± 0.0275 | 0.1568 ± 0.0147 | 0.7235 ± 0.0659 | 0.1345 ± 0.0110 | 0.2267 ± 0.0186 | 0.3855 ± 0.0323 |
| Random Forest | 0.8060 ± 0.0273 | 0.1356 ± 0.0105 | 0.2512 ± 0.0346 | 0.1293 ± 0.0169 | 0.1703 ± 0.0205 | 0.2108 ± 0.0261 |
| Dummy Baseline (Most Frequent) | 0.5000 ± 0.0000 | 0.0487 ± 0.0005 | 0.0000 ± 0.0000 | 0.0000 ± 0.0000 | 0.0000 ± 0.0000 | 0.0000 ± 0.0000 |

### 4. Retraining & Generated Reports
```bash
cd neuroguard/ml-service
python training/train_all_models.py
```
Generates all artifacts under `ml-service/models/<model_name>/` and reports under `ml-service/reports/`:
- `model_comparison.csv`, `model_comparison.json`, `model_comparison.md`, `training_log.txt`
- `confusion_matrix_<model>.png` (all 5 models + `dummy_baseline`)
- `roc_curves_all_models.png`, `pr_curves_all_models.png`, `calibration_curves.png`
- `feature_importance_logistic_regression.png`, `feature_importance_random_forest.png`, `feature_importance_xgboost.png`, `feature_importance_lightgbm.png`

### 5. Risk Stratification Thresholds
- **Lower Predicted Risk**: $0.0\% \le P < 20.0\%$
- **Moderate Predicted Risk**: $20.0\% \le P < 50.0\%$
- **Higher Predicted Risk**: $50.0\% \le P \le 100.0\%$

---

## 📊 Database & Storage Architecture (Excel `.xlsx` Layer)

Workbooks are stored in `backend/storage/` and protected by `FileMutex` (`backend/storage/mutex.js`):

| Workbook | Description | Key Fields |
|---|---|---|
| `users.xlsx` | User accounts & credentials | `id`, `code`, `role`, `name`, `email`, `password_hash`, `created_at` |
| `patients.xlsx` | Patient demographic baseline | `id`, `user_id`, `patient_code`, `age`, `gender`, `created_at` |
| `profiles.xlsx` | Legacy profile compatibility | `id`, `user_id`, `gender`, `age`, `created_at` |
| `assessments.xlsx` | Submitted clinical inputs | `id`, `user_id`, `patient_code`, 10 clinical features, `created_at` |
| `predictions.xlsx` | ML output + all 5 models | `id`, `assessment_id`, `model_id`, `probability`, `risk_category`, `shap_values`, `all_models`, `created_at` |
| `model_registry.xlsx` | All 5 registered models | `id`, `model_name`, `version`, `algorithm`, `metrics`, `threshold`, `status` |
| `counters.xlsx` | Atomic sequential IDs | `key` (`patient_seq`), `value` |
| `notifications.xlsx` | User notifications | `id`, `user_id`, `title`, `body`, `read`, `created_at` |
| `password_resets.xlsx` | Password reset tokens | `id`, `user_id`, `token`, `expires_at`, `used` |

---

## 🔌 API Endpoints Reference

### Backend Orchestration API (`http://localhost:3001/api/v1`)
- **Auth**: `POST /api/v1/auth/register`, `POST /api/v1/auth/register/patient`, `POST /api/v1/auth/login`, `GET /api/v1/auth/me`, `POST /api/v1/auth/forgot-password`, `POST /api/v1/auth/reset-password`
- **User Profile**: `GET /api/v1/users/profile`, `PUT /api/v1/users/profile`, `PUT /api/v1/users/change-password`, `DELETE /api/v1/users/account`
- **Assessments**:
  - `POST /api/v1/assessments` — Runs all 5 models via FastAPI (optional `model` field overrides the primary model, defaults to active `lightgbm`), persists assessment + prediction + `all_models`, returns unified result.
  - `GET /api/v1/assessments`, `GET /api/v1/assessments/stats`, `GET /api/v1/assessments/:id`, `GET /api/v1/assessments/:id/report`, `DELETE /api/v1/assessments/:id`
- **Models**: `GET /api/v1/model/info` — Returns active model, all 5 registered models, and the full 5-model comparison report.

### Python ML Microservice API (`http://localhost:8000`)
- `GET /` — Service status
- `GET /health` — Health & model load check
- `GET /model-info` — Active model metadata + 5-model comparison JSON
- `POST /predict` — Runs all 5 models simultaneously and returns primary `prediction`, `probability`, `risk_category`, `shap_values`, and `all_models` (optional `"model"` field: `"logistic_regression" | "random_forest" | "xgboost" | "svm" | "lightgbm"`).

---

## 📂 Project Directory Structure

```
neuroguard/
├── .env.example
├── README.md
│
├── frontend/                        # React 18 + Vite SPA (port 3000)
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js
│   └── src/
│       ├── App.jsx
│       ├── index.css
│       ├── context/                 # AuthContext, ThemeContext, I18nContext, ToastContext
│       ├── services/api.js
│       ├── styles/dashboard.css
│       ├── components/              # Navbar, Footer, DashboardLayout, ProtectedRoute, RiskBadge, SHAPChart, ModelPerformanceCard
│       └── pages/                   # LandingPage, PatientLoginPage, PatientRegisterPage, PatientDashboardPage, AssessmentPage, ResultPage, HistoryPage, ModelInfoPage, ProfilePage, ForgotPasswordPage, ResetPasswordPage
│
├── backend/                         # Node.js + Express Gateway (port 3001)
│   ├── server.js
│   ├── app.js
│   ├── package.json
│   ├── config/config.js
│   ├── controllers/                 # authController, userController, patientController, assessmentController, modelController, notificationController
│   ├── middleware/                  # authMiddleware, validationMiddleware, errorHandler
│   ├── routes/                      # authRoutes, userRoutes, patientRoutes, assessmentRoutes, modelRoutes, notificationRoutes
│   ├── services/                    # assessmentService, mlClientService, excelStorageService
│   ├── storage/                     # mutex.js, schemas.js, initStorage.js, *Repository.js, *.xlsx
│   └── tests/                       # test_excel_storage.js, test_api_endpoints.js
│
└── ml-service/                      # Python FastAPI ML Microservice (port 8000)
    ├── requirements.txt
    ├── test_api.py
    ├── test_all_models.py           # Verifies /predict + SHAP across all 5 models
    ├── api/                         # main.py, schemas.py, predictor.py, routers/
    ├── data/                        # healthcare-dataset-stroke-data.csv
    ├── models/                      # logistic_regression/, random_forest/, xgboost/, svm/, lightgbm/
    ├── reports/                     # model_comparison.{csv,json,md}, confusion matrices, ROC/PR/calibration & feature importance plots
    └── training/                    # train_all_models.py, 01_eda.py, 02_train.py, export_weights.py
```

---

## 🚀 How to Run Locally

### 1. Start the Python ML Service (`http://localhost:8000`)
```bash
cd neuroguard/ml-service
pip install -r requirements.txt
uvicorn api.main:app --reload --port 8000
```

### 2. Start the Node.js Backend (`http://localhost:3001`)
```bash
cd neuroguard/backend
npm install
npm start
```

### 3. Start the React Frontend (`http://localhost:3000`)
```bash
cd neuroguard/frontend
npm install
npm run dev
```

---

## 🧪 Testing & Verification

```bash
# Test all 5 ML models & SHAP response shapes
cd neuroguard/ml-service
python test_all_models.py

# Test backend storage & API endpoints
cd neuroguard/backend
npm test
```

---

## 🔑 Demo Account

| Account | Unique ID Code | Email | Password |
| :--- | :--- | :--- | :--- |
| **Patient** | `NG-P-000001` | `demo.patient1@neuroguard.com` | `Password@123` |
| **Patient** | `NG-P-000002` | `demo.patient2@neuroguard.com` | `Password@123` |

*NeuroGuard — Academic Healthcare AI Prototype | Developed for educational, research, and preventive health analysis.*
