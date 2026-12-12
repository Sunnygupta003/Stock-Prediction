/**
 * NeuroGuard — Assessment & Prediction Controller
 */

const assessmentService = require('../services/assessmentService');

class AssessmentController {
  /**
   * Submit new clinical assessment & run ML prediction
   */
  async submit(req, res, next) {
    try {
      const result = await assessmentService.submitAssessment(req.user.id, req.body);
      res.status(201).json({
        success: true,
        data: result
      });
    } catch (err) {
      next(err);
    }
  }

  /**
   * Get all past assessments for the authenticated user
   */
  async getHistory(req, res, next) {
    try {
      const assessments = await assessmentService.getUserAssessments(req.user.id);
      res.status(200).json({
        success: true,
        data: {
          assessments
        }
      });
    } catch (err) {
      next(err);
    }
  }

  /**
   * Get KPI metrics & trend statistics for dashboard
   */
  async getStats(req, res, next) {
    try {
      const stats = await assessmentService.getUserStats(req.user.id);
      res.status(200).json({
        success: true,
        data: stats
      });
    } catch (err) {
      next(err);
    }
  }

  /**
   * Get single assessment by ID with prediction & SHAP values
   */
  async getById(req, res, next) {
    try {
      const result = await assessmentService.getAssessmentById(req.params.id, req.user);
      res.status(200).json({
        success: true,
        data: result
      });
    } catch (err) {
      next(err);
    }
  }

  /**
   * Get formatted clinical report data for PDF or print view
   */
  async getReport(req, res, next) {
    try {
      const report = await assessmentService.getAssessmentReport(req.params.id, req.user);
      res.status(200).json({
        success: true,
        data: report
      });
    } catch (err) {
      next(err);
    }
  }

  /**
   * Delete an assessment by ID
   */
  async delete(req, res, next) {
    try {
      await assessmentService.deleteAssessment(req.params.id, req.user.id);
      res.status(200).json({
        success: true,
        message: 'Assessment deleted successfully'
      });
    } catch (err) {
      next(err);
    }
  }
}

module.exports = new AssessmentController();
