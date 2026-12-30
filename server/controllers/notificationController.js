const asyncHandler = require('../utils/asyncHandler');
const notificationService = require('../services/notificationService');
const ApiError = require('../utils/ApiError');

const getNotifications = asyncHandler(async (req, res) => {
  const data = await notificationService.getUserNotifications(req.user._id, {
    limit: Number(req.query.limit) || 50,
    unreadOnly: req.query.unreadOnly === 'true',
  });
  res.status(200).json({
    success: true,
    data,
  });
});

const markRead = asyncHandler(async (req, res) => {
  const notification = await notificationService.markNotificationRead(req.user._id, req.params.id);
  if (!notification) {
    throw new ApiError(404, 'Notification not found.');
  }
  res.status(200).json({
    success: true,
    data: { notification },
  });
});

const markAllRead = asyncHandler(async (req, res) => {
  const result = await notificationService.markAllRead(req.user._id);
  res.status(200).json({
    success: true,
    message: 'All notifications marked as read.',
    data: result,
  });
});

module.exports = { getNotifications, markRead, markAllRead };
