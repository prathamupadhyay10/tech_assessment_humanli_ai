const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const dashboardService = require('../services/dashboard.service');
const notificationService = require('../services/notification.service');
const userService = require('../services/user.service');

exports.dashboardStats = asyncHandler(async (req, res) => {
  const stats = await dashboardService.getStats(req.user);
  sendSuccess(res, { data: stats });
});

exports.listNotifications = asyncHandler(async (req, res) => {
  const { notifications, meta } = await notificationService.listNotifications(req.query, req.user);
  sendSuccess(res, { data: notifications, meta });
});

exports.markNotificationRead = asyncHandler(async (req, res) => {
  const notification = await notificationService.markAsRead(req.params.id, req.user);
  sendSuccess(res, { data: notification });
});

exports.markAllNotificationsRead = asyncHandler(async (req, res) => {
  const result = await notificationService.markAllAsRead(req.user);
  sendSuccess(res, { message: 'All notifications marked as read', data: result });
});

exports.listUsers = asyncHandler(async (req, res) => {
  const { users, meta } = await userService.listUsers(req.query);
  sendSuccess(res, { data: users, meta });
});

exports.setUserStatus = asyncHandler(async (req, res) => {
  const user = await userService.setActive(req.params.id, req.body.isActive, req.user);
  sendSuccess(res, { message: user.isActive ? 'User activated' : 'User deactivated', data: user });
});
