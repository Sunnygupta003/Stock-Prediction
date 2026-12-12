/**
 * NeuroGuard — Model Registry Repository
 * 
 * Data access layer for model_registry.xlsx
 */

const { v4: uuidv4 } = require('uuid');
const { excelStorage } = require('../services/excelStorageService');

const VALID_STATUSES = new Set(['candidate', 'approved', 'active', 'retired']);

class ModelRepository {
  /**
   * Get currently active model
   */
  async getActiveModel() {
    const active = await excelStorage.findOne('model_registry', (m) => m.status === 'active');
    if (!active) return null;
    return this._formatModel(active);
  }

  /**
   * Find model by UUID
   */
  async findById(id) {
    if (!id) return null;
    const model = await excelStorage.findById('model_registry', id);
    if (!model) return null;
    return this._formatModel(model);
  }

  async findByName(modelName) {
    if (!modelName) return null;
    const model = await excelStorage.findOne('model_registry', (m) => m.model_name === modelName);
    if (!model) return null;
    return this._formatModel(model);
  }

  /**
   * Get all registered models
   */
  async findAll() {
    const all = await excelStorage.getAll('model_registry');
    return all.map((m) => this._formatModel(m));
  }

  /**
   * Register a new model version
   */
  async create(data) {
    const {
      model_name,
      version,
      algorithm,
      dataset_version,
      feature_version,
      metrics,
      threshold = 0.5,
      status = 'candidate',
      trained_at
    } = data;

    if (!VALID_STATUSES.has(status)) {
      throw new Error(`Invalid model status: ${status}. Allowed: ${[...VALID_STATUSES].join(', ')}`);
    }

    // If activating this model, retire any currently active model
    if (status === 'active') {
      const currentActive = await excelStorage.findOne('model_registry', (m) => m.status === 'active');
      if (currentActive) {
        await excelStorage.update('model_registry', currentActive.id, { status: 'retired' });
      }
    }

    const serializedMetrics = typeof metrics === 'object' && metrics !== null
      ? JSON.stringify(metrics)
      : String(metrics || '{}');

    const newModel = {
      id: uuidv4(),
      model_name: String(model_name),
      version: String(version),
      algorithm: String(algorithm),
      dataset_version: String(dataset_version),
      feature_version: String(feature_version),
      metrics: serializedMetrics,
      threshold: Number(threshold) || 0.5,
      status,
      trained_at: trained_at || new Date().toISOString()
    };

    const inserted = await excelStorage.insert('model_registry', newModel);
    return this._formatModel(inserted);
  }

  /**
   * Transition model status lifecycle
   */
  async updateStatus(id, newStatus) {
    if (!VALID_STATUSES.has(newStatus)) {
      throw new Error(`Invalid model status: ${newStatus}. Allowed: ${[...VALID_STATUSES].join(', ')}`);
    }

    // If setting to active, retire any existing active model first
    if (newStatus === 'active') {
      const currentActive = await excelStorage.findOne('model_registry', (m) => m.status === 'active');
      if (currentActive && String(currentActive.id) !== String(id)) {
        await excelStorage.update('model_registry', currentActive.id, { status: 'retired' });
      }
    }

    const updated = await excelStorage.update('model_registry', id, { status: newStatus });
    if (!updated) return null;
    return this._formatModel(updated);
  }

  /**
   * Helper to parse JSON metrics safely
   */
  _formatModel(model) {
    let parsedMetrics = {};
    try {
      if (model.metrics) {
        parsedMetrics = JSON.parse(model.metrics);
      }
    } catch {
      parsedMetrics = {};
    }

    return {
      ...model,
      metrics: parsedMetrics
    };
  }
}

module.exports = new ModelRepository();
