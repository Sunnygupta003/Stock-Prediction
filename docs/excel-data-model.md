# NeuroGuard — Excel Data Model Documentation

See also: `database/README.md` for detailed column-level schema.

## Overview

NeuroGuard uses Excel (.xlsx) files as its academic-prototype storage layer.
All file access is handled exclusively by the Node.js backend.
The React frontend has NO direct access to Excel files.

## File Locations

```
backend/storage/
├── users.xlsx
├── profiles.xlsx
├── assessments.xlsx
├── predictions.xlsx
└── model_registry.xlsx
```

## Entity Relationships

```
users ──────────── profiles         (1:1  user_id)
users ──────────── assessments      (1:N  user_id)
assessments ─────  predictions      (1:1  assessment_id)
model_registry ──  predictions      (N:1  model_id)
```

## Key Design Decisions

1. **UUID primary keys** — avoids predictable integer IDs that could be guessed
2. **Hashed passwords** — bcryptjs, never stored or logged in plaintext
3. **ISO timestamp strings** — all dates stored as ISO 8601 UTC strings
4. **JSON strings for nested data** — SHAP values and model metrics stored as JSON strings
5. **Single sheet per workbook** — each .xlsx has one named sheet matching the entity
6. **Headers initialized at startup** — the storage service validates and creates files if missing
7. **Write queue** — sequential writes via async mutex to prevent Excel corruption
8. **Abstracted repositories** — data access goes through repository classes, not direct ExcelJS calls in controllers

## Excel Service Architecture

```
controllers/
  └── assessmentController.js
          |
          v
services/
  └── assessmentService.js       ← business logic
          |
          v
services/
  └── excelStorageService.js     ← ExcelJS operations
          |
          v
backend/storage/*.xlsx           ← files on disk
```

## Repository Functions

### userRepository
- `findById(id)` → user row or null
- `findByEmail(email)` → user row or null
- `create({name, email, password_hash})` → new user
- `update(id, {name})` → updated user

### profileRepository
- `findByUserId(user_id)` → profile row or null
- `create({user_id, gender, age})` → new profile
- `update(user_id, {gender, age})` → updated profile

### assessmentRepository
- `create({user_id, ...features})` → new assessment with UUID id
- `findById(id)` → assessment or null
- `findByUserId(user_id)` → array of assessments

### predictionRepository
- `create({assessment_id, model_id, prediction, probability, risk_category, shap_values})` → new prediction
- `findByAssessmentId(assessment_id)` → prediction or null
- `findByUserId(user_id)` → array of predictions joined with assessments

### modelRepository
- `getActiveModel()` → model_registry row with status='active'
- `findById(id)` → model row or null
- `findAll()` → all model rows
- `create({...})` → new model entry
- `updateStatus(id, status)` → update model status

## Write Safety

```javascript
// Simplified write queue pattern
const asyncMutex = new Mutex(); // from 'async-mutex' package

async function writeToFile(filepath, workbook) {
  const release = await asyncMutex.acquire();
  try {
    await workbook.xlsx.writeFile(filepath);
  } finally {
    release();
  }
}
```

This ensures only one write occurs at a time per file, preventing corruption.

## Startup Validation

On backend startup, the storage service:
1. Checks that the `storage/` directory exists (creates if not)
2. For each .xlsx file, checks if it exists (creates with headers if not)
3. Validates that the expected sheet and columns are present
4. Seeds `model_registry.xlsx` with the active model entry after ML training is complete

## Caching Strategy

To avoid reading Excel on every tiny operation:
- User records may be cached in-memory for the duration of a request (not across requests)
- Model registry is read at startup and cached (re-read on model status change)
- Assessment and prediction data is always read fresh from disk (no staleness risk for user-facing data)

## Limitations

| Limitation | Impact |
|---|---|
| No concurrent writes | Max 1 write at a time per file |
| No transactions | A crash mid-write could corrupt the file |
| File size grows unbounded | No archiving or cleanup implemented |
| No indexes | Lookups are O(n) — adequate for academic prototype |
| Not suitable for production | Documented — service layer abstracted for future migration |
