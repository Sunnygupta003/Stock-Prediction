/**
 * NeuroGuard — Notification Controller
 * 
 * Handles user notifications, read states, and unread badge count.
 */

const notificationRepository = require('../storage/notificationRepository');

class NotificationController {
  /**
   * GET /api/v1/notifications
   * Get all notifications for current logged-in user (newest first)
   */
  async getNotifications(req, res, next) {
    try {
      const notifications = await notificationRepository.findByUserId(req.user.id);
      res.status(200).json({
        success: true,
        data: notifications,
        notifications
      });
    } catch (err) {
      next(err);
    }
  }

  /**
   * PUT /api/v1/notifications/:id/read
   * Mark a specific notification as read
   */
  async markAsRead(req, res, next) {
    try {
      const { id } = req.params;
      const updated = await notificationRepository.markAsRead(id, req.user.id);
      if (!updated) {
        return res.status(404).json({
          success: false,
          message: 'Notification not found'
        });
      }

      res.status(200).json({
        success: true,
        message: 'Notification marked as read',
        data: updated
      });
    } catch (err) {
      if (err.statusCode === 403) {
        return res.status(403).json({ success: false, message: err.message });
      }
      next(err);
    }
  }

  /**
   * PUT /api/v1/notifications/read-all
   * Mark all unread notifications for current user as read
   */
  async markAllAsRead(req, res, next) {
    try {
      const count = await notificationRepository.markAllAsRead(req.user.id);
      res.status(200).json({
        success: true,
        message: `${count} notifications marked as read`,
        count
      });
    } catch (err) {
      next(err);
    }
  }

  /**
   * GET /api/v1/notifications/unread-count
   * Return unread notifications count for badge
   */
  async getUnreadCount(req, res, next) {
    try {
      const count = await notificationRepository.getUnreadCount(req.user.id);
      res.status(200).json({
        success: true,
        unread_count: count,
        count
      });
    } catch (err) {
      next(err);
    }
  }
}

module.exports = new NotificationController();
