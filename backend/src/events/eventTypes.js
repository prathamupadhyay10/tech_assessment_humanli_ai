const EVENTS = Object.freeze({
  TICKET_CREATED: 'ticket.created',
  TICKET_UPDATED: 'ticket.updated',
  TICKET_DELETED: 'ticket.deleted',
  STATUS_CHANGED: 'ticket.status_changed',
  PRIORITY_CHANGED: 'ticket.priority_changed',
  TICKET_ASSIGNED: 'ticket.assigned',
  TICKET_RESOLVED: 'ticket.resolved',
  COMMENT_ADDED: 'comment.added',
});

module.exports = { EVENTS };
