/**
 * NeuroGuard — Model Registry Controller
 */

const fs = require('fs');
const path = require('path');
const modelRepository = require('../storage/modelRepository');
const mlClientService = require('../services/mlClientService');

class ModelController {
  /**
   * Get active model information, all registered models, and 5-model comparison
   */
  async getModelInfo(req, res, next) {
    try {
      const [activeModel, allModels] = await Promise.all([
        modelRepository.getActiveModel(),
        modelRepository.findAll()
      ]);

      if (!activeModel) {
        return res.status(404).json({
          success: false,
          message: 'No active model found in registry'
        });
      }

      let comparison = null;
      try {
        const mlInfo = await mlClientService.getModelInfo();
        comparison = mlInfo?.comparison || null;
      } catch {
        // Fallback to disk report if ML service is offline
        const compPath = path.resolve(__dirname, '../../ml-service/reports/model_comparison.json');
        if (fs.existsSync(compPath)) {
          comparison = JSON.parse(fs.readFileSync(compPath, 'utf8'));
        }
      }

      res.status(200).json({
        success: true,
        data: {
          model: activeModel,
          models: allModels.filter((m) => m.status !== 'retired'),
          comparison,
          risk_thresholds: {
            lower: [0.0, 0.2],
            moderate: [0.2, 0.5],
            higher: [0.5, 1.0]
          }
        }
      });
    } catch (err) {
      next(err);
    }
  }
}

module.exports = new ModelController();
