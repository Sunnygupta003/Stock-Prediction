/**
 * NeuroGuard — Model Info Routes
 */

const express = require('express');
const modelController = require('../controllers/modelController');

const router = express.Router();

// GET /api/v1/model/info
router.get('/info', modelController.getModelInfo);

module.exports = router;
