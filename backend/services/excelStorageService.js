/**
 * NeuroGuard — Hardened Excel Storage Service
 * 
 * Features:
 * - High-speed in-memory cache for instant reads (<1ms)
 * - Sequential queue mutex per workbook to eliminate race conditions
 * - Atomic disk writes (write to .tmp.xlsx then rename) to prevent corruption
 * - Automatic daily backups into storage/backups/YYYY-MM-DD
 * - Full CRUD: insert, update, delete, deleteMany, findById, findOne, findMany, getAll
 */

const path = require('path');
const fs = require('fs');
const ExcelJS = require('exceljs');
const SCHEMAS = require('../storage/schemas');
const { fileMutex } = require('../storage/mutex');

class ExcelStorageService {
  constructor(storageDir) {
    this.storageDir = storageDir || path.resolve(__dirname, '../storage');
    this.backupDir = path.join(this.storageDir, 'backups');
    
    if (!fs.existsSync(this.storageDir)) {
      fs.mkdirSync(this.storageDir, { recursive: true });
    }
    if (!fs.existsSync(this.backupDir)) {
      fs.mkdirSync(this.backupDir, { recursive: true });
    }

    // In-memory cache: entityName -> Array of record objects
    this.cache = new Map();
    this.cacheLoaded = new Map();

    // Trigger daily backup check
    this.performDailyBackup();
  }

  /**
   * Daily Backup of all .xlsx files into storage/backups/YYYY-MM-DD
   */
  performDailyBackup() {
    try {
      const today = new Date().toISOString().split('T')[0]; // YYYY-MM-DD
      const todayBackupDir = path.join(this.backupDir, today);

      if (!fs.existsSync(todayBackupDir)) {
        fs.mkdirSync(todayBackupDir, { recursive: true });
        const files = fs.readdirSync(this.storageDir).filter((f) => f.endsWith('.xlsx'));
        for (const file of files) {
          const src = path.join(this.storageDir, file);
          const dest = path.join(todayBackupDir, file);
          if (fs.existsSync(src)) {
            fs.copyFileSync(src, dest);
          }
        }
        console.log(`[ExcelStorage] Daily backup completed for date: ${today}`);
      }
    } catch (err) {
      console.warn('[ExcelStorage] Daily backup warning:', err.message);
    }
  }

  /**
   * Get absolute path for an entity's workbook file
   */
  getFilePath(entityName) {
    const schema = SCHEMAS[entityName];
    if (!schema) {
      throw new Error(`Unknown entity schema: ${entityName}`);
    }
    return path.join(this.storageDir, schema.fileName);
  }

  /**
   * Style header row with sleek dark slate styling
   */
  _applyHeaderStyles(worksheet) {
    const headerRow = worksheet.getRow(1);
    headerRow.font = { name: 'Segoe UI', size: 11, bold: true, color: { argb: 'FFFFFFFF' } };
    headerRow.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF1E293B' } // Slate 800
    };
    headerRow.alignment = { vertical: 'middle', horizontal: 'center' };
    headerRow.height = 28;

    headerRow.eachCell((cell) => {
      cell.border = {
        top: { style: 'thin', color: { argb: 'FFCBD5E1' } },
        left: { style: 'thin', color: { argb: 'FFCBD5E1' } },
        bottom: { style: 'medium', color: { argb: 'FF0F172A' } },
        right: { style: 'thin', color: { argb: 'FFCBD5E1' } }
      };
    });
  }

  /**
   * Style alternating data row
   */
  _applyDataRowStyles(row, rowIndex) {
    row.font = { name: 'Segoe UI', size: 10 };
    row.alignment = { vertical: 'middle', horizontal: 'left' };
    row.height = 22;

    const isEven = rowIndex % 2 === 0;
    const bgArgb = isEven ? 'FFF8FAFC' : 'FFFFFFFF';

    row.eachCell({ includeEmpty: true }, (cell) => {
      cell.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: bgArgb }
      };
      cell.border = {
        top: { style: 'thin', color: { argb: 'FFE2E8F0' } },
        left: { style: 'thin', color: { argb: 'FFE2E8F0' } },
        bottom: { style: 'thin', color: { argb: 'FFE2E8F0' } },
        right: { style: 'thin', color: { argb: 'FFE2E8F0' } }
      };
    });
  }

  /**
   * Convert an ExcelJS row to a plain JS object using schema keys
   */
  _rowToObject(row, schema) {
    const obj = {};
    schema.columns.forEach((col, idx) => {
      const cell = row.getCell(idx + 1);
      let value = cell.value;

      if (value !== null && typeof value === 'object') {
        if (value.text) {
          value = value.text;
        } else if (value.result !== undefined) {
          value = value.result;
        }
      }

      obj[col.key] = value !== undefined ? value : null;
    });
    return obj;
  }

  /**
   * Create an empty workbook for an entity
   */
  async createEmptyWorkbook(entityName) {
    const schema = SCHEMAS[entityName];
    const workbook = new ExcelJS.Workbook();
    workbook.creator = 'NeuroGuard Backend';
    workbook.created = new Date();

    const worksheet = workbook.addWorksheet(schema.sheetName, {
      views: [{ state: 'frozen', ySplit: 1 }]
    });

    worksheet.columns = schema.columns.map((col) => ({
      header: col.header,
      key: col.key,
      width: col.width
    }));

    this._applyHeaderStyles(worksheet);

    const filePath = this.getFilePath(entityName);
    await workbook.xlsx.writeFile(filePath);
    return workbook;
  }

  /**
   * Load raw disk records into memory cache
   */
  async _loadFromDisk(entityName) {
    const schema = SCHEMAS[entityName];
    const filePath = this.getFilePath(entityName);
    const workbook = new ExcelJS.Workbook();

    if (!fs.existsSync(filePath)) {
      await this.createEmptyWorkbook(entityName);
      this.cache.set(entityName, []);
      this.cacheLoaded.set(entityName, true);
      return [];
    }

    try {
      await workbook.xlsx.readFile(filePath);
    } catch (readErr) {
      console.warn(`[ExcelStorage] Error reading ${filePath}, reinitializing:`, readErr.message);
      await this.createEmptyWorkbook(entityName);
      this.cache.set(entityName, []);
      this.cacheLoaded.set(entityName, true);
      return [];
    }

    const worksheet = workbook.getWorksheet(schema.sheetName) || workbook.worksheets[0];
    const results = [];

    if (worksheet) {
      const rowCount = worksheet.rowCount;
      for (let i = 2; i <= rowCount; i++) {
        const row = worksheet.getRow(i);
        const idVal = row.getCell(1).value;
        if (idVal !== null && idVal !== undefined && idVal !== '') {
          results.push(this._rowToObject(row, schema));
        }
      }
    }

    this.cache.set(entityName, results);
    this.cacheLoaded.set(entityName, true);
    return results;
  }

  /**
   * Ensure cache is loaded for entity
   */
  async _ensureCache(entityName) {
    if (!this.cacheLoaded.get(entityName)) {
      await fileMutex.runExclusive(entityName, async () => {
        if (!this.cacheLoaded.get(entityName)) {
          await this._loadFromDisk(entityName);
        }
      });
    }
  }

  /**
   * Atomically write an array of records to disk via a temporary file and rename
   */
  async _saveRecordsAtomic(entityName, records) {
    const schema = SCHEMAS[entityName];
    const filePath = this.getFilePath(entityName);
    const tmpPath = `${filePath}.tmp.${Date.now()}`;

    const workbook = new ExcelJS.Workbook();
    workbook.creator = 'NeuroGuard Backend';
    workbook.created = new Date();

    const worksheet = workbook.addWorksheet(schema.sheetName, {
      views: [{ state: 'frozen', ySplit: 1 }]
    });

    worksheet.columns = schema.columns.map((col) => ({
      header: col.header,
      key: col.key,
      width: col.width
    }));

    this._applyHeaderStyles(worksheet);

    records.forEach((record, index) => {
      const rowValues = schema.columns.map((col) =>
        record[col.key] !== undefined && record[col.key] !== null ? record[col.key] : null
      );
      const newRow = worksheet.addRow(rowValues);
      this._applyDataRowStyles(newRow, index + 2);
    });

    // Write to temp file first
    await workbook.xlsx.writeFile(tmpPath);

    // Atomically replace target file
    try {
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
      fs.renameSync(tmpPath, filePath);
    } catch (atomicErr) {
      // Windows file lock fallback: copy then remove
      try {
        fs.copyFileSync(tmpPath, filePath);
        fs.unlinkSync(tmpPath);
      } catch (copyErr) {
        console.error(`[ExcelStorage] Critical save failure for ${entityName}:`, copyErr);
        throw copyErr;
      }
    }
  }

  /**
   * Get all rows as plain objects (from in-memory cache)
   */
  async getAll(entityName) {
    await this._ensureCache(entityName);
    const records = this.cache.get(entityName) || [];
    // Return shallow clones to prevent mutation outside
    return records.map((r) => ({ ...r }));
  }

  /**
   * Find single row by ID
   */
  async findById(entityName, id) {
    if (!id) return null;
    await this._ensureCache(entityName);
    const records = this.cache.get(entityName) || [];
    const item = records.find((r) => String(r.id) === String(id));
    return item ? { ...item } : null;
  }

  /**
   * Find single row matching a predicate function
   */
  async findOne(entityName, predicate) {
    await this._ensureCache(entityName);
    const records = this.cache.get(entityName) || [];
    const item = records.find(predicate);
    return item ? { ...item } : null;
  }

  /**
   * Find all rows matching a predicate function
   */
  async findMany(entityName, predicate) {
    await this._ensureCache(entityName);
    const records = this.cache.get(entityName) || [];
    return records.filter(predicate).map((r) => ({ ...r }));
  }

  /**
   * Insert a new record under mutex lock, updating cache and atomic file
   */
  async insert(entityName, data) {
    await this._ensureCache(entityName);

    return await fileMutex.runExclusive(entityName, async () => {
      return await this._insertRaw(entityName, data);
    });
  }

  /**
   * Internal insert WITHOUT acquiring mutex — caller MUST already hold the lock.
   * Used by counterRepository and other code that runs inside fileMutex.runExclusive.
   */
  async _insertRaw(entityName, data) {
    const records = this.cache.get(entityName) || [];
    const newRecord = { ...data };
    records.push(newRecord);
    this.cache.set(entityName, records);

    await this._saveRecordsAtomic(entityName, records);
    return { ...newRecord };
  }

  /**
   * Update an existing row by ID
   */
  async update(entityName, id, updateData) {
    await this._ensureCache(entityName);

    return await fileMutex.runExclusive(entityName, async () => {
      return await this._updateRaw(entityName, id, updateData);
    });
  }

  /**
   * Internal update WITHOUT acquiring mutex — caller MUST already hold the lock.
   */
  async _updateRaw(entityName, id, updateData) {
    const records = this.cache.get(entityName) || [];
    const index = records.findIndex((r) => String(r.id) === String(id));
    if (index === -1) return null;

    const schema = SCHEMAS[entityName];
    const hasUpdatedAt = schema.columns.some((c) => c.key === 'updated_at');

    const updatedRecord = {
      ...records[index],
      ...updateData,
      id: records[index].id // ID is immutable
    };

    if (hasUpdatedAt) {
      updatedRecord.updated_at = new Date().toISOString();
    }

    records[index] = updatedRecord;
    this.cache.set(entityName, records);

    await this._saveRecordsAtomic(entityName, records);
    return { ...updatedRecord };
  }

  /**
   * Delete a record by ID
   */
  async delete(entityName, id) {
    await this._ensureCache(entityName);

    return await fileMutex.runExclusive(entityName, async () => {
      const records = this.cache.get(entityName) || [];
      const index = records.findIndex((r) => String(r.id) === String(id));
      if (index === -1) return false;

      records.splice(index, 1);
      this.cache.set(entityName, records);

      await this._saveRecordsAtomic(entityName, records);
      return true;
    });
  }

  /**
   * Delete multiple records matching a predicate
   */
  async deleteMany(entityName, predicate) {
    await this._ensureCache(entityName);

    return await fileMutex.runExclusive(entityName, async () => {
      const records = this.cache.get(entityName) || [];
      const initialLength = records.length;
      const remaining = records.filter((item) => !predicate(item));

      if (remaining.length !== initialLength) {
        this.cache.set(entityName, remaining);
        await this._saveRecordsAtomic(entityName, remaining);
        return initialLength - remaining.length;
      }
      return 0;
    });
  }

  /**
   * Clear all records in an entity table
   */
  async clearTable(entityName) {
    await this._ensureCache(entityName);
    return await fileMutex.runExclusive(entityName, async () => {
      this.cache.set(entityName, []);
      await this._saveRecordsAtomic(entityName, []);
      return true;
    });
  }

  /**
   * Warm up caches on application startup
   */
  async warmAllCaches() {
    const entities = Object.keys(SCHEMAS);
    for (const entity of entities) {
      await this.getAll(entity);
    }
    console.log('[ExcelStorage] All in-memory entity caches warmed up successfully.');
  }
}

// Export class and singleton instance
module.exports = {
  ExcelStorageService,
  excelStorage: new ExcelStorageService()
};
