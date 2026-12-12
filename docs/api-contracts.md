# NeuroGuard — API Contracts

## Base URL

```
http://localhost:3001/api/v1
```

## Response Format

### Success
```json
{
  "success": true,
  "data": { ... }
}
```

### Error
```json
{
  "success": false,
  "message": "Descriptive error message",
  "errors": [ ... ]  // optional: validation error details
}
```

---

## Authentication Endpoints

### POST /auth/register

**Description**: Register a new user account.

**Authentication**: None required

**Request Body**:
```json
{
  "name": "Jane Doe",
  "email": "jane@example.com",
  "password": "SecurePass123!",
  "confirmPassword": "SecurePass123!"
}
```

**Validation**:
- `name`: Required, non-empty string
- `email`: Required, valid email format, must be unique
- `password`: Required, min 8 characters, must contain upper/lower/digit
- `confirmPassword`: Must match `password`

**Success Response** (201):
```json
{
  "success": true,
  "data": {
    "message": "Account created successfully. Please login."
  }
}
```

**Error Responses**:
- 400: Validation error
- 409: Email already registered
- 500: Server error

---

### POST /auth/login

**Description**: Login and receive JWT.

**Authentication**: None required

**Request Body**:
```json
{
  "email": "jane@example.com",
  "password": "SecurePass123!"
}
```

**Success Response** (200):
```json
{
  "success": true,
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": {
      "id": "uuid-here",
      "name": "Jane Doe",
      "email": "jane@example.com"
    }
  }
}
```

**Error Responses**:
- 400: Validation error
- 401: Invalid email or password
- 500: Server error

---

## User Endpoints (Protected)

All require: `Authorization: Bearer <token>` header

### GET /users/profile

**Description**: Get the authenticated user's profile.

**Success Response** (200):
```json
{
  "success": true,
  "data": {
    "user": {
      "id": "uuid",
      "name": "Jane Doe",
      "email": "jane@example.com",
      "created_at": "2026-09-18T01:00:00.000Z"
    },
    "profile": {
      "id": "uuid",
      "gender": "Female",
      "age": 30
    }
  }
}
```

---

### PUT /users/profile

**Description**: Update user name and profile info.

**Request Body**:
```json
{
  "name": "Jane Smith",
  "gender": "Female",
  "age": 31
}
```

**Success Response** (200):
```json
{
  "success": true,
  "data": {
    "message": "Profile updated successfully"
  }
}
```

---

## Assessment Endpoints (Protected)

### POST /assessments

**Description**: Submit a new assessment. Triggers ML prediction automatically.

**Request Body**:
```json
{
  "gender": "Female",
  "age": 49,
  "hypertension": 0,
  "heart_disease": 0,
  "ever_married": "Yes",
  "work_type": "Private",
  "Residence_type": "Urban",
  "avg_glucose_level": 171.23,
  "bmi": 34.4,
  "smoking_status": "smokes"
}
```

**Validation**:
- `age`: Number, 1–120
- `hypertension`: 0 or 1
- `heart_disease`: 0 or 1
- `avg_glucose_level`: Number, 50–500
- `bmi`: Number, 10–80
- All categoricals: must be valid enum value

**Success Response** (201):
```json
{
  "success": true,
  "data": {
    "assessment": {
      "id": "assessment-uuid",
      "user_id": "user-uuid",
      "gender": "Female",
      "age": 49,
      "hypertension": 0,
      "heart_disease": 0,
      "ever_married": "Yes",
      "work_type": "Private",
      "residence_type": "Urban",
      "avg_glucose_level": 171.23,
      "bmi": 34.4,
      "smoking_status": "smokes",
      "created_at": "2026-09-18T01:30:00.000Z"
    },
    "prediction": {
      "id": "prediction-uuid",
      "prediction": 0,
      "probability": 0.184,
      "risk_category": "Moderate Predicted Risk",
      "model_name": "stroke_model",
      "model_version": "v1",
      "shap_values": { ... }
    }
  }
}
```

**Error Responses**:
- 400: Validation error
- 503: ML service unavailable
- 500: Server error

---

### GET /assessments

**Description**: Get all assessments for the authenticated user.

**Success Response** (200):
```json
{
  "success": true,
  "data": {
    "assessments": [
      {
        "id": "uuid",
        "created_at": "2026-09-18T01:30:00.000Z",
        "probability": 0.184,
        "risk_category": "Moderate Predicted Risk",
        "model_version": "v1"
      }
    ]
  }
}
```

---

### GET /assessments/:id

**Description**: Get a single assessment with its prediction.

**Authorization**: Only the assessment's owner may access it.

**Success Response** (200):
```json
{
  "success": true,
  "data": {
    "assessment": { ... full assessment object ... },
    "prediction": { ... full prediction object including shap_values ... }
  }
}
```

**Error Responses**:
- 403: Not authorized (different user's assessment)
- 404: Assessment not found
- 500: Server error

---

## ML Service Endpoints (Internal — not exposed to frontend)

### POST /predict (FastAPI — Port 8000)

**Description**: Receive 10 features, return prediction + SHAP values.

**Request Body**:
```json
{
  "gender": "Male",
  "age": 67,
  "hypertension": 1,
  "heart_disease": 1,
  "ever_married": "Yes",
  "work_type": "Private",
  "Residence_type": "Urban",
  "avg_glucose_level": 228.69,
  "bmi": 36.6,
  "smoking_status": "formerly smoked"
}
```

**Response**:
```json
{
  "prediction": 1,
  "probability": 0.823,
  "risk_category": "Higher Predicted Risk",
  "model_name": "stroke_model",
  "model_version": "v1",
  "shap_values": {
    "age": 0.42,
    "avg_glucose_level": 0.31,
    "hypertension": 0.18,
    "heart_disease": 0.15,
    "bmi": 0.08,
    "smoking_status": -0.05,
    "work_type": -0.02,
    "gender": 0.01,
    "ever_married": -0.01,
    "Residence_type": 0.00
  }
}
```

**Note**: All values above are EXAMPLES ONLY — actual values come from the model.

### GET /health (FastAPI)

**Response**:
```json
{
  "status": "healthy",
  "model_loaded": true,
  "model_version": "v1"
}
```

### GET /model-info (FastAPI)

**Response**:
```json
{
  "model_name": "stroke_model",
  "version": "v1",
  "algorithm": "XGBoost",
  "trained_at": "2026-09-18T00:00:00.000Z",
  "features": ["gender", "age", "hypertension", "heart_disease", "ever_married", "work_type", "Residence_type", "avg_glucose_level", "bmi", "smoking_status"]
}
```
