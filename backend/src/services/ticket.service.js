const Ticket = require('../models/Ticket');
const Comment = require('../models/Comment');
const Notification = require('../models/Notification');
const ActivityLog = require('../models/ActivityLog');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const { bus, EVENTS } = require('../events');
const { getPagination, buildMeta, escapeRegex, idOf } = require('../utils/query');
const {
  ROLES,
  TICKET_STATUS,
  STATUS_TRANSITIONS,
  OWNER_EDITABLE_STATUSES,
} = require('../config/constants');

const USER_FIELDS = 'name email role';

const isAdmin = (user) => user.role === ROLES.ADMIN;
const isOwner = (ticket, user) => idOf(ticket.createdBy) === user._id.toString();

function withRelations(query) {
  return query.populate('createdBy', USER_FIELDS).populate('assignedTo', USER_FIELDS);
}

async function getTicketOrFail(id) {
  const ticket = await withRelations(Ticket.findById(id));
  if (!ticket) throw ApiError.notFound('Ticket not found');
  return ticket;
}

// A user asking for someone else's ticket gets a 404, not a 403,
// so ticket ids belonging to other people can't be discovered.
function assertCanView(ticket, user) {
  if (!isAdmin(user) && !isOwner(ticket, user)) throw ApiError.notFound('Ticket not found');
}

function assertCanModify(ticket, user, action) {
  assertCanView(ticket, user);
  if (isAdmin(user)) return;
  if (!OWNER_EDITABLE_STATUSES.includes(ticket.status)) {
    throw ApiError.forbidden(`You can only ${action} a ticket while it is still open`);
  }
}

const SORT_FIELDS = {
  createdAt: 'createdAt',
  updatedAt: 'updatedAt',
  lastActivityAt: 'lastActivityAt',
  priority: 'priorityWeight',
  status: 'status',
  title: 'title',
};

function buildFilter(query, user) {
  const filter = {};

  if (!isAdmin(user)) {
    filter.createdBy = user._id;
  } else {
    if (query.createdBy) filter.createdBy = query.createdBy;
    if (query.assignedTo === 'me') filter.assignedTo = user._id;
    else if (query.assignedTo === 'unassigned') filter.assignedTo = null;
    else if (query.assignedTo) filter.assignedTo = query.assignedTo;
  }

  ['status', 'priority', 'category'].forEach((key) => {
    if (query[key]) filter[key] = query[key];
  });

  if (query.search) {
    const rx = new RegExp(escapeRegex(query.search), 'i');
    filter.$or = [{ title: rx }, { description: rx }, { ticketNumber: rx }];
  }

  return filter;
}

async function listTickets(query, user) {
  const { page, limit, skip } = getPagination(query);
  const filter = buildFilter(query, user);
  const sortField = SORT_FIELDS[query.sortBy] || 'createdAt';
  const direction = query.order === 'asc' ? 1 : -1;

  const [tickets, total] = await Promise.all([
    withRelations(Ticket.find(filter))
      .select('-description')
      .sort({ [sortField]: direction, _id: direction })
      .skip(skip)
      .limit(limit),
    Ticket.countDocuments(filter),
  ]);

  return { tickets, meta: buildMeta(total, page, limit) };
}

async function getTicket(id, user) {
  const ticket = await getTicketOrFail(id);
  assertCanView(ticket, user);
  return ticket;
}

async function createTicket(data, user) {
  const ticket = await Ticket.create({ ...data, createdBy: user._id });
  await ticket.populate('createdBy', USER_FIELDS);

  bus.publish(EVENTS.TICKET_CREATED, { ticket, actor: user });
  return ticket;
}

async function updateTicket(id, data, user) {
  const ticket = await getTicketOrFail(id);
  assertCanModify(ticket, user, 'edit');

  const changes = Object.keys(data)
    .filter((field) => ticket[field] !== data[field])
    .map((field) => ({ field, from: ticket[field], to: data[field] }));

  if (!changes.length) return ticket;

  changes.forEach(({ field, to }) => {
    ticket[field] = to;
  });
  ticket.lastActivityAt = new Date();
  await ticket.save();

  bus.publish(EVENTS.TICKET_UPDATED, { ticket, actor: user, changes });
  return ticket;
}

async function deleteTicket(id, user) {
  const ticket = await getTicketOrFail(id);
  assertCanModify(ticket, user, 'delete');

  await Promise.all([
    Comment.deleteMany({ ticket: ticket._id }),
    Notification.deleteMany({ ticket: ticket._id }),
    ticket.deleteOne(),
  ]);

  bus.publish(EVENTS.TICKET_DELETED, { ticket, actor: user });
}

// ----- Admin only -----

async function changeStatus(id, status, admin) {
  const ticket = await getTicketOrFail(id);
  const from = ticket.status;

  if (from === status) throw ApiError.badRequest(`Ticket is already ${status.replace('_', ' ')}`);
  if (!STATUS_TRANSITIONS[from].includes(status)) {
    throw ApiError.badRequest(`Cannot move a ticket from "${from}" to "${status}"`);
  }

  ticket.status = status;
  ticket.lastActivityAt = new Date();
  if (status === TICKET_STATUS.RESOLVED) ticket.resolvedAt = new Date();
  if (status === TICKET_STATUS.CLOSED) ticket.closedAt = new Date();
  if (status === TICKET_STATUS.OPEN || status === TICKET_STATUS.IN_PROGRESS) {
    // Reopened: the old resolution no longer counts.
    ticket.resolvedAt = undefined;
    ticket.closedAt = undefined;
  }

  // Picking up an unassigned ticket assigns it to whoever started working on it.
  let autoAssigned = false;
  if (status === TICKET_STATUS.IN_PROGRESS && !ticket.assignedTo) {
    ticket.assignedTo = admin._id;
    autoAssigned = true;
  }

  await ticket.save();
  await ticket.populate('assignedTo', USER_FIELDS);

  const changes = { field: 'status', from, to: status };
  bus.publish(EVENTS.STATUS_CHANGED, { ticket, actor: admin, changes });
  if (status === TICKET_STATUS.RESOLVED) bus.publish(EVENTS.TICKET_RESOLVED, { ticket, actor: admin });
  if (autoAssigned) bus.publish(EVENTS.TICKET_ASSIGNED, { ticket, actor: admin, assignee: admin });

  return ticket;
}

async function changePriority(id, priority, admin) {
  const ticket = await getTicketOrFail(id);
  const from = ticket.priority;
  if (from === priority) throw ApiError.badRequest(`Priority is already ${priority}`);

  ticket.priority = priority;
  ticket.lastActivityAt = new Date();
  await ticket.save();

  bus.publish(EVENTS.PRIORITY_CHANGED, {
    ticket,
    actor: admin,
    changes: { field: 'priority', from, to: priority },
  });
  return ticket;
}

async function assignTicket(id, assigneeId, admin) {
  const ticket = await getTicketOrFail(id);

  let assignee = null;
  if (assigneeId) {
    assignee = await User.findOne({ _id: assigneeId, role: ROLES.ADMIN, isActive: true });
    if (!assignee) throw ApiError.badRequest('Tickets can only be assigned to an active admin');
  }

  if (idOf(ticket.assignedTo) === idOf(assignee)) return ticket;

  ticket.assignedTo = assignee ? assignee._id : null;
  ticket.lastActivityAt = new Date();
  await ticket.save();
  await ticket.populate('assignedTo', USER_FIELDS);

  bus.publish(EVENTS.TICKET_ASSIGNED, { ticket, actor: admin, assignee });
  return ticket;
}

async function getActivity(id, user) {
  const ticket = await getTicketOrFail(id);
  assertCanView(ticket, user);

  return ActivityLog.find({ ticket: ticket._id })
    .sort({ createdAt: 1 })
    .populate('actor', 'name role');
}

module.exports = {
  listTickets,
  getTicket,
  createTicket,
  updateTicket,
  deleteTicket,
  changeStatus,
  changePriority,
  assignTicket,
  getActivity,
  getTicketOrFail,
  assertCanView,
};
