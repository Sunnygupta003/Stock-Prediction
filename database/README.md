# NeuroGuard — Excel Database Schema

This document describes the Excel-based data model used by NeuroGuard as its academic storage layer.

> ⚠️ Excel is used as an academic prototype storage solution. It is NOT suitable for high-concurrency production deployments. The service/repository layer is abstracted so that Excel backends can be replaced with PostgreSQL/MySQL without modifying the frontend.

---

## Storage Location

```
backend/storage/
├── users.xlsx
├── profiles.xlsx
├── assessments.xlsx
├── predictions.xlsx
└── model_registry.xlsx
```

---

## Entity Relationships

```
users.id ──────────────→ profiles.user_id
users.id ──────────────→ assessments.user_id
assessments.id ────────→ predictions.assessment_id
model_registry.id ─────→ predictions.model_id
```

---

## users.xlsx

**Sheet name**: `users`

| Column | Type | Constraints | Description |
|---|---|---|---|
| id | String (UUID) | Primary Key, Unique | Auto-generated UUID |
| name | String | Required | User's full name |
| email | String | Unique, Required | User's email address |
| password_hash | String | Required | bcrypt hash (NEVER returned by API) |
| created_at | String (ISO) | Auto | Record creation timestamp |
| updated_at | String (ISO) | Auto | Last update timestamp |

**Rules**:
- Passwords are NEVER stored in plaintext
- `email` must be unique across all rows
- `password_hash` is NEVER returned in any API response
- UUIDs are used as `id` to avoid sequential ID enumeration attacks

---

## profiles.xlsx

**Sheet name**: `profiles`

| Column | Type | Constraints | Description |
|---|---|---|---|
| id | String (UUID) | Primary Key, Unique | Auto-generated UUID |
| user_id | String (UUID) | Foreign Key → users.id | Links to user |
| gender | String | Optional | Male / Female / Other |
| age | Number | Optional | User age |
| created_at | String (ISO) | Auto | Record creation timestamp |
| updated_at | String (ISO) | Auto | Last update timestamp |

**Rules**:
- One profile per user (1:1 relationship)
- `user_id` must match a valid `users.id`

---

## assessments.xlsx

**Sheet name**: `assessments`

| Column | Type | Constraints | Description |
|---|---|---|---|
| id | String (UUID) | Primary Key, Unique | Auto-generated UUID |
| user_id | String (UUID) | Foreign Key → users.id | Links to user |
| gender | String | Required | Male / Female / Other |
| age | Number | Required | Patient age |
| hypertension | Number (0/1) | Required | 0 = No, 1 = Yes |
| heart_disease | Number (0/1) | Required | 0 = No, 1 = Yes |
| ever_married | String | Required | Yes / No |
| work_type | String | Required | Private / Self-employed / Govt_job / children / Never_worked |
| residence_type | String | Required | Urban / Rural |
| avg_glucose_level | Number | Required | Average blood glucose (mg/dL) |
| bmi | Number | Required | Body Mass Index |
| smoking_status | String | Required | formerly smoked / never smoked / smokes / Unknown |
| created_at | String (ISO) | Auto | Submission timestamp |

**Rules**:
- `user_id` must match a valid `users.id` (verified before insert)
- Each submitted assessment gets a new UUID
- All 10 model features are stored
- No fabricated records are inserted

---

## predictions.xlsx

**Sheet name**: `predictions`

| Column | Type | Constraints | Description |
|---|---|---|---|
| id | String (UUID) | Primary Key, Unique | Auto-generated UUID |
| assessment_id | String (UUID) | Foreign Key → assessments.id | Links to assessment |
| model_id | String (UUID) | Foreign Key → model_registry.id | Model used |
| prediction | Number (0/1) | Required | Binary class prediction |
| probability | Number | Required | Model confidence (0.0–1.0) |
| risk_category | String | Required | Application-defined risk tier |
| shap_values | String (JSON) | Optional | Serialized SHAP feature contributions |
| created_at | String (ISO) | Auto | Prediction timestamp |

**Rules**:
- `assessment_id` must match a valid `assessments.id` (verified before insert)
- `probability` and `prediction` come directly from the ML model — never hard-coded
- `shap_values` are stored as a JSON string for display on the result page
- One prediction per assessment (1:1)

---

## model_registry.xlsx

**Sheet name**: `model_registry`

| Column | Type | Constraints | Description |
|---|---|---|---|
| id | String (UUID) | Primary Key, Unique | Auto-generated UUID |
| model_name | String | Required | e.g., stroke_model |
| version | String | Required | e.g., v1 |
| algorithm | String | Required | e.g., XGBoost |
| dataset_version | String | Required | e.g., fedesoriano_v1 |
| feature_version | String | Required | e.g., features_v1 (10 features) |
| metrics | String (JSON) | Required | Serialized evaluation metrics |
| status | String | Required | candidate / approved / active / retired |
| trained_at | String (ISO) | Required | When model was trained |

**Status Lifecycle**:
```
candidate → approved → active
                         ↓
                      retired (when superseded)
```

**Rules**:
- Only ONE model may have `status = active` at any time
- Status transitions require human approval (not automatic)
- Metrics come from actual model evaluation — never fabricated
- The prediction service reads the active model at startup

---

## Concurrency Safety

Because multiple HTTP requests may attempt to read/write Excel files simultaneously:

1. All write operations are serialized through a **write queue / mutex**
2. The service reads the workbook, modifies in memory, then writes back safely
3. During write, no other write to the same file is permitted
4. Read operations are generally safe to run concurrently
5. Files are validated (structure check) at service startup

**Documented Limitation**: This approach is adequate for a low-concurrency academic prototype. For production, replace with a proper relational database.

---

## ID Generation

All `id` fields use `uuid` (v4) generated by Node.js:

```javascript
const { v4: uuidv4 } = require('uuid');
const id = uuidv4();
```

---

## Date Serialization

All timestamps are stored as ISO 8601 strings:

```
2026-09-18T01:15:00.000Z
```

---

*This document describes the academic Excel data model for NeuroGuard.*
