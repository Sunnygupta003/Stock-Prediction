/**
 * NeuroGuard — User Repository
 * 
 * Data access layer for users.xlsx
 * Supports:
 * - Collision-free sequential IDs (NG-P-000001, NG-D-000001)
 * - Multi-identifier lookup (by ID, by Email, or by Code)
 * - Strict bcrypt password hashing
 */

const { v4: uuidv4 } = require('uuid');
const bcrypt = require('bcryptjs');
const { excelStorage } = require('../services/excelStorageService');
const counterRepository = require('./counterRepository');

class UserRepository {
  /**
   * Register a new user with collision-free sequential code
   */
  async create({ name, email, password, role = 'patient', phone = '', avatar = '', code = null }) {
    if (!name || !email || !password) {
      throw new Error('Name, email, and password are required.');
    }

    const normalizedEmail = email.trim().toLowerCase();
    const normalizedRole = 'patient';

    // Check email uniqueness
    const existingEmail = await this.findByEmail(normalizedEmail);
    if (existingEmail) {
      const error = new Error('A user with this email address already exists.');
      error.statusCode = 409;
      throw error;
    }

    // Generate or validate sequential code
    let userCode = code;
    if (!userCode) {
      userCode = await counterRepository.getNextCode(normalizedRole);
    } else {
      userCode = userCode.toUpperCase().trim();
      const existingCode = await this.findByCode(userCode);
      if (existingCode) {
        const error = new Error(`User code ${userCode} is already assigned.`);
        error.statusCode = 409;
        throw error;
      }
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    const now = new Date().toISOString();
    const newUser = {
      id: uuidv4(),
      code: userCode,
      role: normalizedRole,
      name: name.trim(),
      email: normalizedEmail,
      phone: phone ? phone.trim() : '',
      password_hash: passwordHash,
      status: 'active',
      avatar: avatar || '',
      last_login: null,
      created_at: now,
      updated_at: now
    };

    await excelStorage.insert('users', newUser);

    // Return safe copy without password_hash
    const { password_hash, ...safeUser } = newUser;
    return safeUser;
  }

  /**
   * Find user by email (returns password_hash for internal auth verification)
   */
  async findByEmail(email) {
    if (!email) return null;
    const normalized = email.trim().toLowerCase();
    return await excelStorage.findOne('users', (u) => u.email && u.email.toLowerCase() === normalized);
  }

  /**
   * Find user by code e.g. "NG-P-000001" (returns password_hash for auth)
   */
  async findByCode(code) {
    if (!code) return null;
    const normalized = code.trim().toUpperCase();
    return await excelStorage.findOne('users', (u) => u.code && u.code.toUpperCase() === normalized);
  }

  /**
   * Smart lookup: find by Code (if matches NG-[PDA]-\d{6}) or by Email
   */
  async findByIdentifier(identifier) {
    if (!identifier) return null;
    const trimmed = identifier.trim();
    const isCode = /^NG-[PDA]-\d{6}$/i.test(trimmed);

    if (isCode) {
      return await this.findByCode(trimmed);
    }
    return await this.findByEmail(trimmed);
  }

  /**
   * Find user by UUID
   */
  async findById(id, includePassword = false) {
    if (!id) return null;
    const user = await excelStorage.findById('users', id);
    if (!user) return null;

    if (!includePassword) {
      const { password_hash, ...safeUser } = user;
      return safeUser;
    }
    return user;
  }

  /**
   * Update user details
   */
  async update(id, updateData) {
    const safeUpdates = {};
    if (updateData.name !== undefined) safeUpdates.name = updateData.name.trim();
    if (updateData.phone !== undefined) safeUpdates.phone = updateData.phone.trim();
    if (updateData.avatar !== undefined) safeUpdates.avatar = updateData.avatar;
    if (updateData.status !== undefined) safeUpdates.status = updateData.status;

    const updated = await excelStorage.update('users', id, safeUpdates);
    if (!updated) return null;

    const { password_hash, ...safeUser } = updated;
    return safeUser;
  }

  /**
   * Update user password
   */
  async updatePassword(id, newPassword) {
    if (!id || !newPassword) throw new Error('ID and new password are required');
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(newPassword, salt);

    const updated = await excelStorage.update('users', id, { password_hash: passwordHash });
    if (!updated) return null;
    const { password_hash, ...safeUser } = updated;
    return safeUser;
  }

  /**
   * Update last login timestamp
   */
  async updateLastLogin(id) {
    if (!id) return null;
    const now = new Date().toISOString();
    return await excelStorage.update('users', id, { last_login: now });
  }

  /**
   * Delete user by ID
   */
  async delete(id) {
    if (!id) return false;
    return await excelStorage.delete('users', id);
  }

  /**
   * Get all users (sanitized)
   */
  async findAll() {
    const all = await excelStorage.getAll('users');
    return all.map(({ password_hash, ...safe }) => safe);
  }

  async getAll() {
    return this.findAll();
  }
}

module.exports = new UserRepository();
