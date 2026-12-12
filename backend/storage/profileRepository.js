/**
 * NeuroGuard — Profile Repository
 * 
 * Data access layer for profiles.xlsx (1:1 with users)
 */

const { v4: uuidv4 } = require('uuid');
const { excelStorage } = require('../services/excelStorageService');

class ProfileRepository {
  /**
   * Create or update a user profile
   */
  async create({ user_id, gender = null, age = null }) {
    if (!user_id) {
      throw new Error('user_id is required to create a profile.');
    }

    // Check if profile already exists for this user
    const existing = await this.findByUserId(user_id);
    if (existing) {
      return await this.update(user_id, { gender, age });
    }

    const now = new Date().toISOString();
    const newProfile = {
      id: uuidv4(),
      user_id,
      gender: gender || null,
      age: age !== null && age !== undefined ? Number(age) : null,
      created_at: now,
      updated_at: now
    };

    return await excelStorage.insert('profiles', newProfile);
  }

  /**
   * Find profile by user UUID
   */
  async findByUserId(user_id) {
    if (!user_id) return null;
    return await excelStorage.findOne('profiles', (p) => String(p.user_id) === String(user_id));
  }

  /**
   * Find profile by profile UUID
   */
  async findById(id) {
    if (!id) return null;
    return await excelStorage.findById('profiles', id);
  }

  /**
   * Update profile by user UUID
   */
  async update(user_id, updateData) {
    const existing = await this.findByUserId(user_id);
    if (!existing) {
      return await this.create({ user_id, ...updateData });
    }

    const safeUpdates = {};
    if (updateData.gender !== undefined) safeUpdates.gender = updateData.gender;
    if (updateData.age !== undefined) safeUpdates.age = Number(updateData.age);

    return await excelStorage.update('profiles', existing.id, safeUpdates);
  }

  /**
   * Delete profile by user UUID
   */
  async deleteByUserId(user_id) {
    if (!user_id) return false;
    return await excelStorage.deleteMany('profiles', (p) => String(p.user_id) === String(user_id));
  }
}

module.exports = new ProfileRepository();
