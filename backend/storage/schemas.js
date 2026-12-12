/**
 * NeuroGuard — Excel Schema Definitions
 */

const SCHEMAS = {
  counters: {
    sheetName: 'counters',
    fileName: 'counters.xlsx',
    columns: [
      { header: 'Key', key: 'key', width: 20 },
      { header: 'Value', key: 'value', width: 14 },
      { header: 'Updated At', key: 'updated_at', width: 26 }
    ]
  },

  users: {
    sheetName: 'users',
    fileName: 'users.xlsx',
    columns: [
      { header: 'ID', key: 'id', width: 38 },
      { header: 'Code', key: 'code', width: 16 },
      { header: 'Role', key: 'role', width: 14 },
      { header: 'Name', key: 'name', width: 26 },
      { header: 'Email', key: 'email', width: 32 },
      { header: 'Phone', key: 'phone', width: 18 },
      { header: 'Password Hash', key: 'password_hash', width: 65 },
      { header: 'Status', key: 'status', width: 12 },
      { header: 'Avatar', key: 'avatar', width: 60 },
      { header: 'Last Login', key: 'last_login', width: 26 },
      { header: 'Created At', key: 'created_at', width: 26 },
      { header: 'Updated At', key: 'updated_at', width: 26 }
    ]
  },

  patients: {
    sheetName: 'patients',
    fileName: 'patients.xlsx',
    columns: [
      { header: 'ID', key: 'id', width: 38 },
      { header: 'User ID', key: 'user_id', width: 38 },
      { header: 'Patient Code', key: 'patient_code', width: 16 },
      { header: 'Age', key: 'age', width: 10 },
      { header: 'Gender', key: 'gender', width: 12 },
      { header: 'Blood Group', key: 'blood_group', width: 14 },
      { header: 'Emergency Contact', key: 'emergency_contact', width: 24 },
      { header: 'Data Sharing Consent', key: 'data_sharing_consent', width: 22 },
      { header: 'Consent Updated At', key: 'consent_updated_at', width: 26 },
      { header: 'Created At', key: 'created_at', width: 26 },
      { header: 'Updated At', key: 'updated_at', width: 26 }
    ]
  },

  assessments: {
    sheetName: 'assessments',
    fileName: 'assessments.xlsx',
    columns: [
      { header: 'ID', key: 'id', width: 38 },
      { header: 'User ID', key: 'user_id', width: 38 },
      { header: 'Patient ID', key: 'patient_id', width: 38 },
      { header: 'Patient Code', key: 'patient_code', width: 16 },
      { header: 'Gender', key: 'gender', width: 12 },
      { header: 'Age', key: 'age', width: 10 },
      { header: 'Hypertension', key: 'hypertension', width: 15 },
      { header: 'Heart Disease', key: 'heart_disease', width: 15 },
      { header: 'Ever Married', key: 'ever_married', width: 15 },
      { header: 'Work Type', key: 'work_type', width: 18 },
      { header: 'Residence Type', key: 'residence_type', width: 16 },
      { header: 'Avg Glucose Level', key: 'avg_glucose_level', width: 18 },
      { header: 'BMI', key: 'bmi', width: 12 },
      { header: 'Smoking Status', key: 'smoking_status', width: 20 },
      { header: 'Notes', key: 'notes', width: 35 },
      { header: 'Created At', key: 'created_at', width: 26 }
    ]
  },

  predictions: {
    sheetName: 'predictions',
    fileName: 'predictions.xlsx',
    columns: [
      { header: 'ID', key: 'id', width: 38 },
      { header: 'Assessment ID', key: 'assessment_id', width: 38 },
      { header: 'Model ID', key: 'model_id', width: 38 },
      { header: 'Prediction', key: 'prediction', width: 14 },
      { header: 'Probability', key: 'probability', width: 15 },
      { header: 'Risk Category', key: 'risk_category', width: 26 },
      { header: 'SHAP Values', key: 'shap_values', width: 55 },
      { header: 'All Models', key: 'all_models', width: 65 },
      { header: 'Created At', key: 'created_at', width: 26 }
    ]
  },

  notifications: {
    sheetName: 'notifications',
    fileName: 'notifications.xlsx',
    columns: [
      { header: 'ID', key: 'id', width: 38 },
      { header: 'User ID', key: 'user_id', width: 38 },
      { header: 'Type', key: 'type', width: 16 },
      { header: 'Title', key: 'title', width: 30 },
      { header: 'Body', key: 'body', width: 60 },
      { header: 'Message', key: 'message', width: 60 },
      { header: 'Link', key: 'link', width: 35 },
      { header: 'Read', key: 'read', width: 10 },
      { header: 'Created At', key: 'created_at', width: 26 }
    ]
  },

  password_resets: {
    sheetName: 'password_resets',
    fileName: 'password_resets.xlsx',
    columns: [
      { header: 'ID', key: 'id', width: 38 },
      { header: 'User ID', key: 'user_id', width: 38 },
      { header: 'Token', key: 'token', width: 45 },
      { header: 'Expires At', key: 'expires_at', width: 26 },
      { header: 'Used', key: 'used', width: 10 },
      { header: 'Created At', key: 'created_at', width: 26 }
    ]
  },

  model_registry: {
    sheetName: 'model_registry',
    fileName: 'model_registry.xlsx',
    columns: [
      { header: 'ID', key: 'id', width: 38 },
      { header: 'Model Name', key: 'model_name', width: 20 },
      { header: 'Version', key: 'version', width: 12 },
      { header: 'Algorithm', key: 'algorithm', width: 24 },
      { header: 'Dataset Version', key: 'dataset_version', width: 20 },
      { header: 'Feature Version', key: 'feature_version', width: 20 },
      { header: 'Metrics', key: 'metrics', width: 45 },
      { header: 'Threshold', key: 'threshold', width: 12 },
      { header: 'Status', key: 'status', width: 14 },
      { header: 'Trained At', key: 'trained_at', width: 26 }
    ]
  },

  profiles: {
    sheetName: 'profiles',
    fileName: 'profiles.xlsx',
    columns: [
      { header: 'ID', key: 'id', width: 38 },
      { header: 'User ID', key: 'user_id', width: 38 },
      { header: 'Gender', key: 'gender', width: 14 },
      { header: 'Age', key: 'age', width: 10 },
      { header: 'Created At', key: 'created_at', width: 26 },
      { header: 'Updated At', key: 'updated_at', width: 26 }
    ]
  }
};

module.exports = SCHEMAS;
