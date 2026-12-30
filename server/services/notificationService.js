const { Notification } = require('../models/Notification');
const { emitToUser } = require('../sockets');

const createNotification = async ({ recipient, title, message, type = 'SYSTEM', metadata = {} }) => {
  if (!recipient) return null;
  const notification = await Notification.create({
    recipient,
    title,
    message,
    type,
    metadata,
  });

  emitToUser(recipient, 'notification:new', {
    _id: notification._id,
    title: notification.title,
    message: notification.message,
    type: notification.type,
    isRead: notification.isRead,
    metadata: notification.metadata,
    createdAt: notification.createdAt,
  });

  return notification;
};

const getUserNotifications = async (userId, { limit = 50, unreadOnly = false } = {}) => {
  const filter = { recipient: userId };
  if (unreadOnly) filter.isRead = false;

  const [notifications, unreadCount] = await Promise.all([
    Notification.find(filter).sort({ createdAt: -1 }).limit(Math.min(limit, 100)).lean(),
    Notification.countDocuments({ recipient: userId, isRead: false }),
  ]);

  return { notifications, unreadCount };
};

const markNotificationRead = async (userId, notificationId) => {
  const notification = await Notification.findOneAndUpdate(
    { _id: notificationId, recipient: userId },
    { isRead: true },
    { returnDocument: 'after' }
  );
  return notification;
};

const markAllRead = async (userId) => {
  const result = await Notification.updateMany(
    { recipient: userId, isRead: false },
    { isRead: true }
  );
  return { modifiedCount: result.modifiedCount };
};

module.exports = {
  createNotification,
  getUserNotifications,
  markNotificationRead,
  markAllRead,
};
