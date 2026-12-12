/**
 * NeuroGuard — Auth Routes
 */

const express = require('express');
const { body } = require('express-validator');
const authController = require('../controllers/authController');
const authMiddleware = require('../middleware/authMiddleware');
const validate = require('../middleware/validationMiddleware');

const router = express.Router();

// POST /api/v1/auth/register/patient
router.post(
  '/register/patient',
  [
    body('name').trim().notEmpty().withMessage('Name is required'),
    body('email').trim().isEmail().withMessage('Please enter a valid email address'),
    body('password')
      .isLength({ min: 8 })
      .withMessage('Password must be at least 8 characters long'),
    body('age').notEmpty().withMessage('Age is required').isFloat({ min: 1, max: 120 }),
    body('gender').notEmpty().withMessage('Gender is required'),
    body('consent').isBoolean().withMessage('Consent boolean is required'),
    validate
  ],
  authController.registerPatient
);

// POST /api/v1/auth/register (legacy / generic)
router.post(
  '/register',
  [
    body('name').trim().notEmpty().withMessage('Name is required'),
    body('email').trim().isEmail().withMessage('Please enter a valid email address'),
    body('password')
      .isLength({ min: 8 })
      .withMessage('Password must be at least 8 characters long'),
    body('age').optional({ nullable: true }).isFloat({ min: 1, max: 120 }),
    body('gender').optional({ nullable: true }).isIn(['Male', 'Female', 'Other']),
    body('data_sharing_consent').optional().isBoolean(),
    validate
  ],
  authController.register
);

// POST /api/v1/auth/login
router.post(
  '/login',
  [
    body('identifier')
      .optional()
      .trim()
      .custom((value, { req }) => {
        const id = value || req.body.email;
        if (!id || !String(id).trim()) {
          throw new Error('Please enter your Patient ID or email');
        }
        return true;
      }),
    body('email').optional().trim(),
    body('password').notEmpty().withMessage('Password is required'),
    validate
  ],
  authController.login
);

// POST /api/v1/auth/forgot-password
router.post(
  '/forgot-password',
  [
    body('email').trim().isEmail().withMessage('Please enter a valid email address'),
    validate
  ],
  authController.forgotPassword
);

// POST /api/v1/auth/reset-password
router.post(
  '/reset-password',
  [
    body('token').notEmpty().withMessage('Reset token is required'),
    body('newPassword')
      .isLength({ min: 8 })
      .withMessage('Password must be at least 8 characters long')
      .matches(/[A-Z]/)
      .withMessage('Password must contain at least one uppercase letter')
      .matches(/[a-z]/)
      .withMessage('Password must contain at least one lowercase letter')
      .matches(/[0-9]/)
      .withMessage('Password must contain at least one number'),
    validate
  ],
  authController.resetPassword
);

// GET /api/v1/auth/me
router.get('/me', authMiddleware, authController.me);

module.exports = router;
