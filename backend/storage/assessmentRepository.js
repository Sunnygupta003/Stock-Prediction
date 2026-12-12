/**
 * NeuroGuard — Assessment Repository
 * 
 * Data access layer for assessments.xlsx (1:N with users)
 */

const { v4: uuidv4 } = require('uuid');
const { excelStorage } = require('../services/excelStorageService');

class AssessmentRepository {
  /**
   * Record a new patient clinical assessment
   */
  async create(data) {
    const {
      user_id,
      gender,
      age,
      hypertension,
      heart_disease,
      ever_married,
      work_type,
      residence_type,
      avg_glucose_level,
      bmi,
      smoking_status,
      notes = ''
    } = data;

    const userId = user_id || data.patient_id;
    if (!userId) {
      throw new Error('user_id or patient_id is required to record an assessment.');
    }

    const newAssessment = {
      id: uuidv4(),
      user_id: userId,
      patient_id: data.patient_id || userId,
      patient_code: data.patient_code || '',
      gender: String(gender),
      age: Number(age),
      hypertension: Number(hypertension),
      heart_disease: Number(heart_disease),
      ever_married: String(ever_married),
      work_type: String(work_type),
      residence_type: String(residence_type),
      avg_glucose_level: Number(avg_glucose_level),
      bmi: Number(bmi),
      smoking_status: String(smoking_status),
      notes: notes ? String(notes).trim() : '',
      created_at: new Date().toISOString()
    };

    return await excelStorage.insert('assessments', newAssessment);
  }

  /**
   * Find assessment by UUID
   */
  async findById(id) {
    if (!id) return null;
    return await excelStorage.findById('assessments', id);
  }

  /**
   * Get all assessments for a user, sorted descending by created_at
   */
  async findByUserId(user_id) {
    if (!user_id) return [];
    const rows = await excelStorage.findMany('assessments', (a) => String(a.user_id) === String(user_id));
    return rows.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  }

  /**
   * Delete assessment by ID and delete its linked prediction
   */
  async delete(id) {
    if (!id) return false;
    const predictionRepo = require('./predictionRepository');
    await predictionRepo.deleteByAssessmentId(id);
    return await excelStorage.delete('assessments', id);
  }

  /**
   * Delete all assessments for a user
   */
  async deleteByUserId(user_id) {
    if (!user_id) return 0;
    const userAssessments = await this.findByUserId(user_id);
    const predictionRepo = require('./predictionRepository');
    for (const a of userAssessments) {
      await predictionRepo.deleteByAssessmentId(a.id);
    }
    return await excelStorage.deleteMany('assessments', (a) => String(a.user_id) === String(user_id));
  }

  /**
   * Update assessment notes
   */
  async updateNotes(id, notes) {
    if (!id) return null;
    return await excelStorage.update('assessments', id, { notes: String(notes || '').trim() });
  }

  /**
   * Get all assessments across all users
   */
  async findAll() {
    const rows = await excelStorage.getAll('assessments');
    return rows.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  }
}

module.exports = new AssessmentRepository();
