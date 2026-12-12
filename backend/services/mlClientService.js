/**
 * NeuroGuard — ML Client Service
 * 
 * HTTP client communicating with the internal Python FastAPI ML service.
 */

const axios = require('axios');
const config = require('../config/config');

class MLClientService {
  constructor() {
    this.client = axios.create({
      baseURL: config.ML_SERVICE_URL,
      timeout: 25000,
      headers: {
        'Content-Type': 'application/json'
      }
    });
  }

  /**
   * Request stroke prediction and SHAP feature attributions
   */
  async predict(features) {
    try {
      const payload = {
        gender: String(features.gender),
        age: Number(features.age),
        hypertension: Number(features.hypertension),
        heart_disease: Number(features.heart_disease),
        ever_married: String(features.ever_married),
        work_type: String(features.work_type),
        Residence_type: String(features.Residence_type || features.residence_type),
        avg_glucose_level: Number(features.avg_glucose_level),
        bmi: Number(features.bmi),
        smoking_status: String(features.smoking_status)
      };
      if (features.model) {
        payload.model = String(features.model);
      }

      const response = await this.client.post('/predict', payload);
      return response.data;
    } catch (err) {
      if (err.response) {
        let detailMsg = err.response.data?.detail;
        if (typeof detailMsg === 'object') {
          if (Array.isArray(detailMsg)) {
            detailMsg = detailMsg.map((d) => `${d.loc?.slice(1)?.join('.') || 'field'}: ${d.msg}`).join('; ');
          } else {
            detailMsg = JSON.stringify(detailMsg);
          }
        }
        const error = new Error(`ML Service error: ${detailMsg || err.response.statusText}`);
        error.statusCode = err.response.status;
        throw error;
      } else if (err.code === 'ECONNREFUSED' || err.code === 'ETIMEDOUT') {
        const error = new Error('ML prediction service is currently unavailable. Please ensure the Python service is running.');
        error.statusCode = 503;
        throw error;
      }
      throw err;
    }
  }

  /**
   * Check ML service health
   */
  async getHealth() {
    try {
      const response = await this.client.get('/health');
      return response.data;
    } catch (err) {
      return {
        status: 'unreachable',
        model_loaded: false,
        error: err.message
      };
    }
  }

  /**
   * Fetch active model metadata and metrics
   */
  async getModelInfo() {
    try {
      const response = await this.client.get('/model-info');
      return response.data;
    } catch (err) {
      const error = new Error(`Failed to fetch model info: ${err.message}`);
      error.statusCode = 503;
      throw error;
    }
  }
}

module.exports = new MLClientService();
