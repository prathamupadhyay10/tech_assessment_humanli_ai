const ROLES = Object.freeze({
  USER: 'user',
  ADMIN: 'admin',
});

const TICKET_STATUS = Object.freeze({
  OPEN: 'open',
  IN_PROGRESS: 'in_progress',
  RESOLVED: 'resolved',
  CLOSED: 'closed',
});

const TICKET_PRIORITY = Object.freeze({
  LOW: 'low',
  MEDIUM: 'medium',
  HIGH: 'high',
  URGENT: 'urgent',
});

// Numeric weight so that "sort by priority" gives low < medium < high < urgent
// instead of alphabetical order.
const PRIORITY_WEIGHT = Object.freeze({
  low: 1,
  medium: 2,
  high: 3,
  urgent: 4,
});

const TICKET_CATEGORY = Object.freeze({
  TECHNICAL: 'technical',
  BILLING: 'billing',
  ACCOUNT: 'account',
  FEATURE_REQUEST: 'feature_request',
  GENERAL: 'general',
});

// Which status a ticket is allowed to move to from its current status.
const STATUS_TRANSITIONS = Object.freeze({
  open: ['in_progress', 'resolved', 'closed'],
  in_progress: ['open', 'resolved', 'closed'],
  resolved: ['in_progress', 'closed'],
  closed: ['open'],
});

// Owners can only edit / delete their ticket while nobody has started working on it.
const OWNER_EDITABLE_STATUSES = Object.freeze(['open']);

module.exports = {
  ROLES,
  TICKET_STATUS,
  TICKET_PRIORITY,
  PRIORITY_WEIGHT,
  TICKET_CATEGORY,
  STATUS_TRANSITIONS,
  OWNER_EDITABLE_STATUSES,
};
