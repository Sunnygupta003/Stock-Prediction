/**
 * NeuroGuard — Persistent Counter & Unique ID Generator
 * 
 * Generates collision-free sequential 6-digit IDs:
 * - Patient: NG-P-000001, NG-P-000002...
 * - Doctor:  NG-D-000001, NG-D-000002...
 * - Admin:   NG-A-000001...
 * 
 * Runs strictly under fileMutex lock to ensure zero collisions during concurrent registrations.
 * Uses _insertRaw / _updateRaw to avoid deadlock (caller already holds the mutex).
 */

const { v4: uuidv4 } = require('uuid');
const { excelStorage } = require('../services/excelStorageService');
const { fileMutex } = require('./mutex');

class CounterRepository {
  /**
   * Atomically increment counter and return formatted unique code
   * @param {'patient'|'doctor'|'admin'} role
   * @returns {Promise<string>} e.g. "NG-P-000001"
   */
  async getNextCode() {
    const prefix = 'NG-P';
    const counterKey = 'patient_seq';

    // Ensure cache is loaded before entering exclusive section
    await excelStorage._ensureCache('counters');

    return await fileMutex.runExclusive('counters', async () => {
      // Find current counter (cache is already loaded, no mutex needed for read)
      const records = excelStorage.cache.get('counters') || [];
      const record = records.find((c) => c.key === counterKey);

      let currentVal = 0;
      const now = new Date().toISOString();

      if (!record) {
        currentVal = 1;
        // Use _insertRaw to avoid re-acquiring the mutex
        await excelStorage._insertRaw('counters', {
          id: uuidv4(),
          key: counterKey,
          value: currentVal,
          updated_at: now
        });
      } else {
        currentVal = (parseInt(record.value, 10) || 0) + 1;
        // Use _updateRaw to avoid re-acquiring the mutex
        await excelStorage._updateRaw('counters', record.id, {
          value: currentVal,
          updated_at: now
        });
      }

      // 6 digits zero-padded e.g. "000001"
      const paddedNumber = String(currentVal).padStart(6, '0');
      const code = `${prefix}-${paddedNumber}`;

      return code;
    });
  }

  /**
   * Reset or set counter directly (used in tests or seeding)
   */
  async setCounter(role, value) {
    const counterKey = `${role}_seq`;

    // Ensure cache is loaded before entering exclusive section
    await excelStorage._ensureCache('counters');

    return await fileMutex.runExclusive('counters', async () => {
      const records = excelStorage.cache.get('counters') || [];
      const record = records.find((c) => c.key === counterKey);
      const now = new Date().toISOString();

      if (!record) {
        return await excelStorage._insertRaw('counters', {
          id: uuidv4(),
          key: counterKey,
          value,
          updated_at: now
        });
      } else {
        return await excelStorage._updateRaw('counters', record.id, {
          value,
          updated_at: now
        });
      }
    });
  }
}

module.exports = new CounterRepository();
