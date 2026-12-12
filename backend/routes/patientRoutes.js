/**
 * NeuroGuard — Patient Routes
 */

const express = require('express');
const patientController = require('../controllers/patientController');
const authMiddleware = require('../middleware/authMiddleware');

const router = express.Router();

router.use(authMiddleware);

// GET /api/v1/patient/me & /api/v1/patients/me
router.get('/me', patientController.getMe);

module.exports = router;
