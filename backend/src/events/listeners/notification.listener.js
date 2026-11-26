const Notification = require('../../models/Notification');
const User = require('../../models/User');
const { EVENTS } = require('../eventTypes');
const { ROLES, TICKET_STATUS } = require('../../config/constants');
const { humanize } = require('../../utils/format');
const { idOf } = require('../../utils/query');

async function adminIds() {
  const admins = await User.find({ role: ROLES.ADMIN, isActive: true }).select('_id').lean();
  return admins.map((a) => a._id.toString());
}

// Who should hear about a comment depends on who wrote it.
async function commentRecipients(ticket, actor) {
  const ownerId = idOf(ticket.createdBy);
  if (actor.role === ROLES.ADMIN) return [ownerId];
  const assigneeId = idOf(ticket.assignedTo);
  return assigneeId ? [assigneeId] : adminIds();
}

const rules = {
  [EVENTS.TICKET_CREATED]: async ({ ticket, actor }) => ({
    recipients: await adminIds(),
    message: `New ticket ${ticket.ticketNumber} "${ticket.title}" raised by ${actor.name}`,
  }),

  [EVENTS.TICKET_UPDATED]: async ({ ticket, actor }) => ({
    recipients: actor.role === ROLES.ADMIN ? [idOf(ticket.createdBy)] : [idOf(ticket.assignedTo)],
    message: `${actor.name} updated ticket ${ticket.ticketNumber}`,
  }),

  [EVENTS.STATUS_CHANGED]: async ({ ticket, changes }) => {
    // The resolved event sends its own, friendlier message.
    if (changes.to === TICKET_STATUS.RESOLVED) return null;
    return {
      recipients: [idOf(ticket.createdBy)],
      message: `Your ticket ${ticket.ticketNumber} is now ${humanize(changes.to)}`,
    };
  },

  [EVENTS.PRIORITY_CHANGED]: async ({ ticket, changes }) => ({
    recipients: [idOf(ticket.createdBy)],
    message: `Priority of ${ticket.ticketNumber} changed to ${humanize(changes.to)}`,
  }),

  [EVENTS.TICKET_ASSIGNED]: async ({ ticket, assignee }) =>
    assignee && {
      recipients: [idOf(assignee)],
      message: `Ticket ${ticket.ticketNumber} has been assigned to you`,
    },

  [EVENTS.TICKET_RESOLVED]: async ({ ticket }) => ({
    recipients: [idOf(ticket.createdBy)],
    message: `Good news! Your ticket ${ticket.ticketNumber} has been resolved`,
  }),

  [EVENTS.COMMENT_ADDED]: async ({ ticket, actor }) => ({
    recipients: await commentRecipients(ticket, actor),
    message: `${actor.name} commented on ${ticket.ticketNumber}`,
  }),
};

async function notify(payload) {
  const rule = await rules[payload.event](payload);
  if (!rule) return;

  const actorId = payload.actor._id.toString();
  // Never notify people about their own actions, and drop empty / duplicate ids.
  const recipients = [...new Set(rule.recipients.filter(Boolean))].filter((id) => id !== actorId);
  if (!recipients.length) return;

  await Notification.insertMany(
    recipients.map((recipient) => ({
      recipient,
      ticket: payload.ticket._id,
      type: payload.event,
      message: rule.message,
    }))
  );
}

module.exports = function registerNotificationListener(bus) {
  Object.keys(rules).forEach((event) => bus.subscribe(event, notify, 'notifications'));
};
