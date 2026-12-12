/**
 * NeuroGuard — Prediction Repository
 * 
 * Data access layer for predictions.xlsx (1:1 with assessments)
 */

const { v4: uuidv4 } = require('uuid');
const { excelStorage } = require('../services/excelStorageService');

class PredictionRepository {
  /**
   * Record a new ML stroke risk prediction
   */
  async create(data) {
    const {
      assessment_id,
      model_id,
      prediction,
      probability,
      risk_category,
      shap_values,
      all_models = []
    } = data;

    if (!assessment_id) {
      throw new Error('assessment_id is required to record a prediction.');
    }

    const serializedShap = typeof shap_values === 'object' && shap_values !== null
      ? JSON.stringify(shap_values)
      : String(shap_values || '{}');

    const serializedAllModels = Array.isArray(all_models)
      ? JSON.stringify(all_models)
      : String(all_models || '[]');

    const newPrediction = {
      id: uuidv4(),
      assessment_id,
      model_id: model_id || null,
      prediction: Number(prediction),
      probability: Number(probability),
      risk_category: String(risk_category),
      shap_values: serializedShap,
      all_models: serializedAllModels,
      created_at: new Date().toISOString()
    };

    return await excelStorage.insert('predictions', newPrediction);
  }

  /**
   * Find prediction by UUID
   */
  async findById(id) {
    if (!id) return null;
    const pred = await excelStorage.findById('predictions', id);
    if (!pred) return null;
    return this._formatPrediction(pred);
  }

  /**
   * Find prediction for a specific assessment
   */
  async findByAssessmentId(assessment_id) {
    if (!assessment_id) return null;
    const pred = await excelStorage.findOne(
      'predictions',
      (p) => String(p.assessment_id) === String(assessment_id)
    );
    if (!pred) return null;
    return this._formatPrediction(pred);
  }

  /**
   * Delete prediction by assessment ID
   */
  async deleteByAssessmentId(assessment_id) {
    if (!assessment_id) return 0;
    return await excelStorage.deleteMany(
      'predictions',
      (p) => String(p.assessment_id) === String(assessment_id)
    );
  }

  /**
   * Delete prediction by ID
   */
  async delete(id) {
    if (!id) return false;
    return await excelStorage.delete('predictions', id);
  }

  /**
   * Get all predictions joined with their assessments for a given user
   */
  async findByUserId(user_id) {
    if (!user_id) return [];

    const assessments = await excelStorage.findMany(
      'assessments',
      (a) => String(a.user_id) === String(user_id)
    );

    if (assessments.length === 0) return [];

    const assessmentMap = new Map(assessments.map((a) => [String(a.id), a]));
    const assessmentIds = new Set(assessmentMap.keys());

    const predictions = await excelStorage.findMany(
      'predictions',
      (p) => assessmentIds.has(String(p.assessment_id))
    );

    return predictions
      .map((p) => {
        const assessment = assessmentMap.get(String(p.assessment_id));
        return {
          ...this._formatPrediction(p),
          assessment: assessment || null
        };
      })
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  }

  /**
   * Helper to deserialize JSON fields (e.g. shap_values)
   */
  _formatPrediction(pred) {
    let parsedShap = {};
    try {
      if (pred.shap_values) {
        parsedShap = JSON.parse(pred.shap_values);
      }
    } catch {
      parsedShap = {};
    }

    let parsedAllModels = [];
    try {
      if (pred.all_models) {
        parsedAllModels = JSON.parse(pred.all_models);
      }
    } catch {
      parsedAllModels = [];
    }

    return {
      ...pred,
      shap_values: parsedShap,
      all_models: parsedAllModels
    };
  }
}

module.exports = new PredictionRepository();
