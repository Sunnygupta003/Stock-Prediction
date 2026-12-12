# NeuroGuard — Architecture Documentation

## System Overview

NeuroGuard is composed of three independent services:

1. **React Frontend** — User-facing SPA
2. **Node.js Backend** — REST API + Excel storage
3. **Python FastAPI ML Service** — Prediction + SHAP

These services communicate via HTTP. The frontend NEVER directly accesses Excel files or the ML service.

---

## Component Diagram

```
┌─────────────────────────────────────────────────────────────┐
│                    BROWSER (User)                            │
│                                                              │
│  ┌───────────────────────────────────────────────────────┐  │
│  │              React Frontend (Vite)                     │  │
│  │                                                        │  │
│  │  Pages: Landing / Register / Login / Dashboard         │  │
│  │         Assessment / Result / History / Profile        │  │
│  │                                                        │  │
│  │  Components: Forms / Charts / 3D Brain / Cards         │  │
│  │  Libraries: Tailwind / shadcn/ui / Recharts            │  │
│  │             Three.js / React Three Fiber               │  │
│  └───────────────────────────┬───────────────────────────┘  │
│                               │ HTTP + JWT Bearer            │
└───────────────────────────────┼─────────────────────────────┘
                                │
                                ▼
┌───────────────────────────────────────────────────────────────┐
│                 Node.js + Express Backend                      │
│                      (Port 3001)                               │
│                                                                │
│  Middleware:                                                   │
│    authMiddleware → validates JWT on protected routes          │
│    validationMiddleware → express-validator checks             │
│    errorMiddleware → centralized error handler                 │
│    corsMiddleware → configured CORS for frontend origin        │
│                                                                │
│  Route Layer:                                                  │
│    /api/v1/auth/*         → authRoutes                        │
│    /api/v1/users/*        → userRoutes                        │
│    /api/v1/assessments/*  → assessmentRoutes                  │
│                                                                │
│  Controller Layer:                                             │
│    authController  → register, login                          │
│    userController  → getProfile, updateProfile                │
│    assessmentController → create, list, getById              │
│                                                                │
│  Service Layer:                                                │
│    authService     → bcrypt, JWT                              │
│    userService     → user/profile CRUD                        │
│    assessmentService → assessment + prediction orchestration  │
│    mlService       → HTTP call to FastAPI                     │
│    excelStorageService → all Excel read/write                 │
│                                                                │
│  Repository Layer (Excel-backed):                             │
│    userRepository                                             │
│    profileRepository                                          │
│    assessmentRepository                                       │
│    predictionRepository                                       │
│    modelRepository                                            │
│                                                                │
└───────────────────────────┬───────────────────────────────────┘
                            │ HTTP POST /predict
                            │ (internal, not exposed to frontend)
                            ▼
┌───────────────────────────────────────────────────────────────┐
│               Python FastAPI ML Service                        │
│                      (Port 8000)                               │
│                                                                │
│  Endpoints:                                                    │
│    POST /predict     → main prediction endpoint               │
│    GET  /health      → service health check                   │
│    GET  /model-info  → active model metadata                  │
│                                                                │
│  ML Pipeline:                                                  │
│    Input validation                                           │
│    ↓                                                          │
│    Preprocessing pipeline (loaded from Joblib)               │
│    ↓                                                          │
│    Model inference (loaded from Joblib)                       │
│    ↓                                                          │
│    SHAP explainability                                        │
│    ↓                                                          │
│    Risk category classification                               │
│    ↓                                                          │
│    Response                                                   │
│                                                                │
└───────────────────────────────────────────────────────────────┘
```

---

## Data Flow — Assessment Submission

```
User fills out 4-step assessment form
              |
              | POST /api/v1/assessments
              | {gender, age, hypertension, heart_disease,
              |  ever_married, work_type, Residence_type,
              |  avg_glucose_level, bmi, smoking_status}
              v
Express authMiddleware validates JWT
              |
              v
assessmentController receives request
              |
              v
Input validation (express-validator)
              |
              v
Verify user exists in users.xlsx
              |
              v
Create assessment record in assessments.xlsx
              |
              v
Send 10 features to FastAPI POST /predict
              |
              v
FastAPI: preprocess → model → predict → SHAP
              |
              v
Receive {prediction, probability, risk_category, shap_values, model_version}
              |
              v
Save prediction in predictions.xlsx
              |
              v
Return combined response to frontend
              |
              v
Frontend navigates to Result Page
```

---

## Security Architecture

```
Passwords → bcryptjs hashing → store hash only
           (plaintext NEVER stored or logged)

JWT:
  Issued at login with user id + email payload
  Signed with JWT_SECRET from environment variable
  Validated on every protected route by authMiddleware
  Expiry: configurable (default 7 days)

CORS:
  Configured to allow only FRONTEND_URL origin
  Not wildcard in production

Excel Access:
  Only the backend service layer accesses .xlsx files
  Frontend has NO direct file access
  Write queue prevents concurrent corruption

Input Validation:
  express-validator checks all incoming data
  FastAPI Pydantic models validate ML service input
  No raw user input reaches model inference
```

---

## Deployment Architecture (Development)

```
localhost:5173  → React Vite dev server (frontend)
localhost:3001  → Express dev server (backend)
localhost:8000  → uvicorn FastAPI dev server (ml-service)
```

---

## Module Boundaries

The key design principle is **separation of concerns**:

| Layer | Responsibility |
|---|---|
| Frontend | UI rendering, form state, API calls via Axios |
| Backend Routes | URL mapping, middleware chaining |
| Backend Controllers | Request/response handling |
| Backend Services | Business logic orchestration |
| Backend Repositories | Data access (Excel) |
| ML Service API | Pydantic validation, response shaping |
| ML Service Pipeline | Preprocessing, inference, SHAP |

This means:
- Swapping Excel for PostgreSQL only requires changing the **repository layer**
- Swapping the ML model requires no backend or frontend changes
- Swapping shadcn/ui for another component library only affects the **frontend component layer**
