const Ticket = require('../models/Ticket');
const ActivityLog = require('../models/ActivityLog');
const User = require('../models/User');
const {
  ROLES,
  TICKET_STATUS,
  TICKET_PRIORITY,
  TICKET_CATEGORY,
} = require('../config/constants');

// Turns [{ _id: 'open', count: 3 }] into { open: 3, in_progress: 0, ... }
// so the frontend always gets every key, even when the count is zero.
function toCountMap(rows, keys) {
  const map = Object.fromEntries(keys.map((key) => [key, 0]));
  rows.forEach(({ _id, count }) => {
    if (_id in map) map[_id] = count;
  });
  return map;
}

const groupBy = (match, field) =>
  Ticket.aggregate([{ $match: match }, { $group: { _id: `$${field}`, count: { $sum: 1 } } }]);

async function getStats(user) {
  const admin = user.role === ROLES.ADMIN;
  const match = admin ? {} : { createdBy: user._id };

  const [byStatus, byPriority, byCategory, total, recentTickets] = await Promise.all([
    groupBy(match, 'status'),
    groupBy(match, 'priority'),
    groupBy(match, 'category'),
    Ticket.countDocuments(match),
    Ticket.find(match)
      .sort({ createdAt: -1 })
      .limit(5)
      .select('ticketNumber title status priority createdAt createdBy')
      .populate('createdBy', 'name'),
  ]);

  const stats = {
    total,
    byStatus: toCountMap(byStatus, Object.values(TICKET_STATUS)),
    byPriority: toCountMap(byPriority, Object.values(TICKET_PRIORITY)),
    byCategory: toCountMap(byCategory, Object.values(TICKET_CATEGORY)),
    recentTickets,
  };

  if (admin) {
    const [unassigned, assignedToMe, resolution, totalUsers, recentActivity] = await Promise.all([
      Ticket.countDocuments({ assignedTo: null, status: { $in: [TICKET_STATUS.OPEN, TICKET_STATUS.IN_PROGRESS] } }),
      Ticket.countDocuments({ assignedTo: user._id, status: { $ne: TICKET_STATUS.CLOSED } }),
      Ticket.aggregate([
        { $match: { resolvedAt: { $ne: null } } },
        { $group: { _id: null, avgMs: { $avg: { $subtract: ['$resolvedAt', '$createdAt'] } } } },
      ]),
      User.countDocuments({ role: ROLES.USER }),
      ActivityLog.find().sort({ createdAt: -1 }).limit(8).populate('actor', 'name role'),
    ]);

    stats.unassigned = unassigned;
    stats.assignedToMe = assignedToMe;
    stats.avgResolutionHours = resolution[0]
      ? Math.round((resolution[0].avgMs / 36e5) * 10) / 10
      : null;
    stats.totalUsers = totalUsers;
    stats.recentActivity = recentActivity;
  }

  return stats;
}

module.exports = { getStats };
