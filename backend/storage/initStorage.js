/**
 * NeuroGuard — Excel Storage Initialization Bootstrapper
 * 
 * Ensures storage folder exists, initializes all workbooks with styled headers,
 * and registers all 5 trained ML models in model_registry.xlsx.
 */

const path = require('path');
const fs = require('fs');
const { v4: uuidv4 } = require('uuid');
const SCHEMAS = require('./schemas');
const { excelStorage } = require('../services/excelStorageService');

const TRAINED_MODELS = [
  'logistic_regression',
  'random_forest',
  'xgboost',
  'svm',
  'lightgbm'
];

async function initStorage() {
  console.log('=== Initializing NeuroGuard Excel Storage ===');

  const entities = Object.keys(SCHEMAS);

  for (const entity of entities) {
    const filePath = excelStorage.getFilePath(entity);
    if (!fs.existsSync(filePath)) {
      console.log(`Creating empty workbook: ${entity}.xlsx`);
      await excelStorage.createEmptyWorkbook(entity);
    } else {
      console.log(`Found existing workbook: ${entity}.xlsx`);
    }
  }

  // Register all 5 trained models in model_registry.xlsx
  const existingModels = await excelStorage.getAll('model_registry');
  const existingByName = new Map(existingModels.map((m) => [m.model_name, m]));

  // Retire legacy single stroke_model if 5-model artifacts exist
  const hasNewModels = fs.existsSync(path.resolve(__dirname, '../../ml-service/models/lightgbm/metadata.json'));

  if (hasNewModels) {
    for (const legacy of existingModels) {
      if (!TRAINED_MODELS.includes(legacy.model_name) && legacy.status === 'active') {
        await excelStorage.update('model_registry', legacy.id, { status: 'retired' });
      }
    }

    for (const modelName of TRAINED_MODELS) {
      const metaPath = path.resolve(__dirname, `../../ml-service/models/${modelName}/metadata.json`);
      if (!fs.existsSync(metaPath)) continue;

      try {
        const meta = JSON.parse(fs.readFileSync(metaPath, 'utf8'));
        const status = meta.is_active ? 'active' : 'approved';
        const metricsStr = typeof meta.metrics === 'string' ? meta.metrics : JSON.stringify(meta.metrics || {});
        const thresholdVal = Number(meta.threshold) || 0.5;

        const existing = existingByName.get(modelName);
        if (!existing) {
          await excelStorage.insert('model_registry', {
            id: uuidv4(),
            model_name: modelName,
            version: meta.version || 'v1',
            algorithm: meta.algorithm || modelName,
            dataset_version: meta.dataset_version || 'fedesoriano_v1',
            feature_version: meta.feature_version || 'features_v1',
            metrics: metricsStr,
            threshold: thresholdVal,
            status,
            trained_at: meta.trained_at || new Date().toISOString()
          });
          console.log(`Registered model: ${modelName} (${status}, threshold=${thresholdVal})`);
        } else {
          await excelStorage.update('model_registry', existing.id, {
            algorithm: meta.algorithm || existing.algorithm,
            metrics: metricsStr,
            threshold: thresholdVal,
            status,
            trained_at: meta.trained_at || existing.trained_at
          });
        }
      } catch (err) {
        console.warn(`Could not register model ${modelName}:`, err.message);
      }
    }
  } else {
    const activeModel = existingModels.find((m) => m.status === 'active');
    if (!activeModel) {
      await excelStorage.insert('model_registry', {
        id: uuidv4(),
        model_name: 'logistic_regression',
        version: 'v1',
        algorithm: 'Logistic Regression',
        dataset_version: 'fedesoriano_v1',
        feature_version: 'features_v1',
        metrics: JSON.stringify({ roc_auc: 0.84, recall: 0.8 }),
        threshold: 0.5,
        status: 'active',
        trained_at: new Date().toISOString()
      });
    }
  }

  // Warm up in-memory caches
  await excelStorage.warmAllCaches();

  console.log('=== Excel Storage Initialization Complete ===\n');
}

if (require.main === module) {
  initStorage()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('Storage initialization failed:', err);
      process.exit(1);
    });
}

module.exports = { initStorage };
