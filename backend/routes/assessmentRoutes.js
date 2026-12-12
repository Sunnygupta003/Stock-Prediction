/**
 * NeuroGuard — Assessment Routes
 */

const express = require('express');
const { body, param } = require('express-validator');
const assessmentController = require('../controllers/assessmentController');
const authMiddleware = require('../middleware/authMiddleware');
const validate = require('../middleware/validationMiddleware');

const router = express.Router();

// All assessment routes require authentication
router.use(authMiddleware);

// GET /api/v1/assessments/stats (Aggregated statistics for dashboard)
router.get('/stats', assessmentController.getStats);

// POST /api/v1/assessments (Submit new assessment)
router.post(
  '/',
  [
    body('gender')
      .isIn(['Male', 'Female', 'Other'])
      .withMessage('Gender must be Male, Female, or Other'),
    body('age')
      .isFloat({ min: 1, max: 120 })
      .withMessage('Age must be between 1 and 120'),
    body('hypertension')
      .isInt({ min: 0, max: 1 })
      .withMessage('Hypertension must be 0 (No) or 1 (Yes)'),
    body('heart_disease')
      .isInt({ min: 0, max: 1 })
      .withMessage('Heart disease must be 0 (No) or 1 (Yes)'),
    body('ever_married')
      .isIn(['Yes', 'No'])
      .withMessage('Ever married must be Yes or No'),
    body('work_type')
      .isIn(['Private', 'Self-employed', 'Govt_job', 'children', 'Never_worked', 'Govt job', 'Children', 'Never worked'])
      .withMessage('Invalid work type'),
    body('residence_type')
      .custom((value, { req }) => {
        const val = value || req.body.Residence_type;
        if (!val || !['Urban', 'Rural'].includes(val)) {
          throw new Error('Residence type must be Urban or Rural');
        }
        return true;
      }),
    body('avg_glucose_level')
      .isFloat({ min: 50, max: 500 })
      .withMessage('Average glucose level must be between 50 and 500 mg/dL'),
    body('bmi')
      .isFloat({ min: 10, max: 80 })
      .withMessage('BMI must be between 10 and 80'),
    body('smoking_status')
      .isIn(['formerly smoked', 'never smoked', 'smokes', 'Unknown'])
      .withMessage('Invalid smoking status'),
    body('model')
      .optional({ nullable: true })
      .isIn(['logistic_regression', 'random_forest', 'xgboost', 'svm', 'lightgbm'])
      .withMessage('Invalid model selection'),
    body('notes').optional().trim(),
    validate
  ],
  assessmentController.submit
);

// GET /api/v1/assessments (History list)
router.get('/', assessmentController.getHistory);

// GET /api/v1/assessments/:id/report (Formatted report for PDF / print)
router.get(
  '/:id/report',
  [
    param('id').isUUID().withMessage('Invalid assessment ID format'),
    validate
  ],
  assessmentController.getReport
);

// GET /api/v1/assessments/:id (Single assessment result)
router.get(
  '/:id',
  [
    param('id').isUUID().withMessage('Invalid assessment ID format'),
    validate
  ],
  assessmentController.getById
);

// DELETE /api/v1/assessments/:id (Delete assessment & prediction)
router.delete(
  '/:id',
  [
    param('id').isUUID().withMessage('Invalid assessment ID format'),
    validate
  ],
  assessmentController.delete
);

module.exports = router;
