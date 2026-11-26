const Notification = require('../models/Notification');
const ApiError = require('../utils/ApiError');
const { getPagination, buildMeta } = require('../utils/query');

async function listNotifications(query, user) {
  const { page, limit, skip } = getPagination(query);
  const filter = { recipient: user._id };
  if (query.unread === 'true') filter.isRead = false;

  const [notifications, total, unreadCount] = await Promise.all([
    Notification.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('ticket', 'ticketNumber title status'),
    Notification.countDocuments(filter),
    Notification.countDocuments({ recipient: user._id, isRead: false }),
  ]);

  return { notifications, meta: { ...buildMeta(total, page, limit), unreadCount } };
}

async function markAsRead(id, user) {
  const notification = await Notification.findOneAndUpdate(
    { _id: id, recipient: user._id },
    { isRead: true, readAt: new Date() },
    { new: true }
  );
  if (!notification) throw ApiError.notFound('Notification not found');
  return notification;
}

async function markAllAsRead(user) {
  const result = await Notification.updateMany(
    { recipient: user._id, isRead: false },
    { isRead: true, readAt: new Date() }
  );
  return { updated: result.modifiedCount };
}

module.exports = { listNotifications, markAsRead, markAllAsRead };
