const ActivityLog = require('../../models/ActivityLog');
const { EVENTS } = require('../eventTypes');
const { humanize } = require('../../utils/format');

const describe = {
  [EVENTS.TICKET_CREATED]: ({ ticket }) => `created ticket ${ticket.ticketNumber}`,

  [EVENTS.TICKET_UPDATED]: ({ changes = [] }) =>
    `updated ${changes.map((c) => c.field).join(', ') || 'ticket details'}`,

  [EVENTS.TICKET_DELETED]: ({ ticket }) => `deleted ticket ${ticket.ticketNumber}`,

  [EVENTS.STATUS_CHANGED]: ({ changes }) =>
    `changed status from ${humanize(changes.from)} to ${humanize(changes.to)}`,

  [EVENTS.PRIORITY_CHANGED]: ({ changes }) =>
    `changed priority from ${humanize(changes.from)} to ${humanize(changes.to)}`,

  [EVENTS.TICKET_ASSIGNED]: ({ assignee }) =>
    assignee ? `assigned the ticket to ${assignee.name}` : 'removed the assignee',

  [EVENTS.COMMENT_ADDED]: () => 'added a comment',
};

async function recordActivity(payload) {
  const { event, ticket, actor, changes, comment } = payload;

  const meta = {};
  if (changes) meta.changes = changes;
  if (comment) meta.commentId = comment._id;

  await ActivityLog.create({
    ticket: event === EVENTS.TICKET_DELETED ? undefined : ticket._id,
    ticketNumber: ticket.ticketNumber,
    actor: actor._id,
    action: event,
    message: describe[event](payload),
    meta,
  });
}

// TICKET_RESOLVED is intentionally not logged here: the STATUS_CHANGED event that
// comes with it already records "In Progress -> Resolved" in the timeline.
const LOGGED_EVENTS = Object.keys(describe);

module.exports = function registerActivityListener(bus) {
  LOGGED_EVENTS.forEach((event) => bus.subscribe(event, recordActivity, 'activity-log'));
};
