/**
 * NeuroGuard — Notification Repository
 * 
 * Manages live user notifications in notifications.xlsx
 */

const { v4: uuidv4 } = require('uuid');
const { excelStorage } = require('../services/excelStorageService');

class NotificationRepository {
  async create({ user_id, title, message, body, type = 'info', link = '' }) {
    const content = (body || message || '').trim();
    const newNotif = {
      id: uuidv4(),
      user_id: String(user_id),
      title: (title || '').trim(),
      body: content,
      message: content,
      type,
      read: false,
      link: link || '',
      created_at: new Date().toISOString()
    };
    const saved = await excelStorage.insert('notifications', newNotif);
    return saved;
  }

  async findById(id) {
    if (!id) return null;
    return await excelStorage.findById('notifications', id);
  }

  async findByUserId(userId) {
    if (!userId) return [];
    const all = await excelStorage.getAll('notifications');
    return all
      .filter((n) => String(n.user_id) === String(userId))
      .map((n) => ({
        ...n,
        body: n.body || n.message || '',
        message: n.message || n.body || '',
        read: Boolean(n.read)
      }))
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  }

  async getUnreadCount(userId) {
    if (!userId) return 0;
    const all = await excelStorage.getAll('notifications');
    return all.filter((n) => String(n.user_id) === String(userId) && !n.read).length;
  }

  async markAsRead(id, userId = null) {
    const existing = await excelStorage.findById('notifications', id);
    if (!existing) return null;
    if (userId && String(existing.user_id) !== String(userId)) {
      const err = new Error('Unauthorized notification modification');
      err.statusCode = 403;
      throw err;
    }
    return await excelStorage.update('notifications', id, { read: true });
  }

  async markAllAsRead(userId) {
    if (!userId) return 0;
    const unread = await excelStorage.findMany('notifications', (n) => String(n.user_id) === String(userId) && !n.read);
    for (const notif of unread) {
      await excelStorage.update('notifications', notif.id, { read: true });
    }
    return unread.length;
  }
}

module.exports = new NotificationRepository();
