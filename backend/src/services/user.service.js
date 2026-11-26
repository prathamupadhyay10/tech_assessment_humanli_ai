const User = require('../models/User');
const Ticket = require('../models/Ticket');
const ApiError = require('../utils/ApiError');
const { getPagination, buildMeta, escapeRegex } = require('../utils/query');

async function listUsers(query) {
  const { page, limit, skip } = getPagination(query);
  const filter = {};
  if (query.role) filter.role = query.role;
  if (query.search) {
    const rx = new RegExp(escapeRegex(query.search), 'i');
    filter.$or = [{ name: rx }, { email: rx }];
  }

  const [users, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    User.countDocuments(filter),
  ]);

  // One aggregation for the whole page instead of one count query per user.
  const counts = await Ticket.aggregate([
    { $match: { createdBy: { $in: users.map((u) => u._id) } } },
    {
      $group: {
        _id: '$createdBy',
        total: { $sum: 1 },
        open: { $sum: { $cond: [{ $in: ['$status', ['open', 'in_progress']] }, 1, 0] } },
      },
    },
  ]);
  const countMap = new Map(counts.map((c) => [c._id.toString(), c]));

  const rows = users.map(({ password, __v, ...user }) => {
    const c = countMap.get(user._id.toString());
    return { ...user, ticketCount: c ? c.total : 0, openTicketCount: c ? c.open : 0 };
  });

  return { users: rows, meta: buildMeta(total, page, limit) };
}

async function setActive(id, isActive, admin) {
  if (id === admin._id.toString()) throw ApiError.badRequest('You cannot change your own account status');

  const user = await User.findByIdAndUpdate(id, { isActive }, { new: true });
  if (!user) throw ApiError.notFound('User not found');
  return user;
}

module.exports = { listUsers, setActive };
