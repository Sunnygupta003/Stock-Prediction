/**
 * NeuroGuard — Patient Repository
 * 
 * Manages clinical patient profile and data sharing consent in patients.xlsx
 */

const { v4: uuidv4 } = require('uuid');
const { excelStorage } = require('../services/excelStorageService');

class PatientRepository {
  async create({ user_id, patient_code, age = null, gender = null, blood_group = '', emergency_contact = '', data_sharing_consent = true }) {
    if (!user_id || !patient_code) {
      throw new Error('user_id and patient_code are required for patient record');
    }

    const now = new Date().toISOString();
    const newPatient = {
      id: uuidv4(),
      user_id,
      patient_code: patient_code.toUpperCase().trim(),
      age: age ? Number(age) : null,
      gender: gender || 'Other',
      blood_group: blood_group ? blood_group.trim() : '',
      emergency_contact: emergency_contact ? emergency_contact.trim() : '',
      data_sharing_consent: data_sharing_consent === false ? false : true,
      consent_updated_at: now,
      created_at: now,
      updated_at: now
    };

    return await excelStorage.insert('patients', newPatient);
  }

  async findByUserId(userId) {
    if (!userId) return null;
    return await excelStorage.findOne('patients', (p) => String(p.user_id) === String(userId));
  }

  async findByPatientCode(patientCode) {
    if (!patientCode) return null;
    const normalized = patientCode.trim().toUpperCase();
    return await excelStorage.findOne('patients', (p) => p.patient_code && p.patient_code.toUpperCase() === normalized);
  }

  async findById(id) {
    if (!id) return null;
    return await excelStorage.findById('patients', id);
  }

  async getPrivacy(userId) {
    const patient = await this.findByUserId(userId);
    if (!patient) return null;
    return {
      data_sharing_consent: patient.data_sharing_consent !== false,
      consent_updated_at: patient.consent_updated_at || patient.created_at || new Date().toISOString()
    };
  }

  async updateConsent(userId, consent) {
    const patient = await this.findByUserId(userId);
    if (!patient) return null;

    const now = new Date().toISOString();
    return await excelStorage.update('patients', patient.id, {
      data_sharing_consent: Boolean(consent),
      consent_updated_at: now
    });
  }

  async update(userId, updateData) {
    const patient = await this.findByUserId(userId);
    if (!patient) return null;

    const safeUpdates = {};
    if (updateData.age !== undefined) safeUpdates.age = Number(updateData.age);
    if (updateData.gender !== undefined) safeUpdates.gender = updateData.gender;
    if (updateData.blood_group !== undefined) safeUpdates.blood_group = updateData.blood_group.trim();
    if (updateData.emergency_contact !== undefined) safeUpdates.emergency_contact = updateData.emergency_contact.trim();
    if (updateData.data_sharing_consent !== undefined) {
      safeUpdates.data_sharing_consent = Boolean(updateData.data_sharing_consent);
      safeUpdates.consent_updated_at = new Date().toISOString();
    }

    return await excelStorage.update('patients', patient.id, safeUpdates);
  }

  async getAll() {
    return await excelStorage.getAll('patients');
  }
}

module.exports = new PatientRepository();
