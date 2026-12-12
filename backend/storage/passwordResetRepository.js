/**
 * NeuroGuard — Password Reset Repository
 * 
 * Manages password reset tokens in password_resets.xlsx
 */

const { v4: uuidv4 } = require('uuid');
const crypto = require('crypto');
const { excelStorage } = require('../services/excelStorageService');

class PasswordResetRepository {
  /**
   * Create a new password reset token (valid for 1 hour)
   */
  async createToken(userId) {
    const token = crypto.randomBytes(32).toString('hex');
    const now = new Date();
    const expiresAt = new Date(now.getTime() + 60 * 60 * 1000).toISOString(); // 1 hour

    const resetRecord = {
      id: uuidv4(),
      user_id: userId,
      token,
      expires_at: expiresAt,
      used: 'false',
      created_at: now.toISOString()
    };

    await excelStorage.insert('password_resets', resetRecord);
    return resetRecord;
  }

  /**
   * Find valid, unexpired, unused token
   */
  async findValidToken(token) {
    if (!token) return null;
    const all = await excelStorage.getAll('password_resets');
    const now = new Date().toISOString();

    const record = all.find(
      (r) =>
        r.token === token &&
        String(r.used).toLowerCase() !== 'true' &&
        new Date(r.expires_at) > new Date(now)
    );

    return record || null;
  }

  /**
   * Mark token as used
   */
  async markUsed(id) {
    if (!id) return null;
    return await excelStorage.update('password_resets', id, { used: 'true' });
  }
}

module.exports = new PasswordResetRepository();
