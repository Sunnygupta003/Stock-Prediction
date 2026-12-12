/**
 * NeuroGuard — Notification Routes
 * Any logged-in user can access their notifications.
 */

const express = require('express');
const notificationController = require('../controllers/notificationController');
const authMiddleware = require('../middleware/authMiddleware');

const router = express.Router();

router.use(authMiddleware);

// GET /api/v1/notifications
router.get('/', notificationController.getNotifications);

// GET /api/v1/notifications/unread-count
router.get('/unread-count', notificationController.getUnreadCount);

// PUT /api/v1/notifications/read-all
router.put('/read-all', notificationController.markAllAsRead);

// PUT /api/v1/notifications/:id/read
router.put('/:id/read', notificationController.markAsRead);

module.exports = router;
