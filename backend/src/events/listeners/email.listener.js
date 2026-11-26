const { EVENTS } = require('../eventTypes');
const { ROLES, TICKET_STATUS } = require('../../config/constants');
const { sendMail, escapeHtml } = require('../../services/mail.service');
const { humanize } = require('../../utils/format');
const config = require('../../config/env');

// Emails go only to the ticket owner, and only for things they would actually
// want in their inbox. In-app notifications cover everything else.

const ticketUrl = (ticket) => `${config.clientUrl}/tickets/${ticket._id}`;

const owner = (ticket) => (ticket.createdBy && ticket.createdBy.email ? ticket.createdBy : null);

async function onStatusChanged({ ticket, changes }) {
  const to = owner(ticket);
  if (!to || changes.to === TICKET_STATUS.RESOLVED) return;

  await sendMail({
    to: to.email,
    subject: `[${ticket.ticketNumber}] Status updated to ${humanize(changes.to)}`,
    heading: 'Your ticket status changed',
    body: `Hi ${escapeHtml(to.name)}, the status of <b>${escapeHtml(ticket.title)}</b> moved from
      <b>${humanize(changes.from)}</b> to <b>${humanize(changes.to)}</b>.`,
    ctaUrl: ticketUrl(ticket),
  });
}

async function onResolved({ ticket }) {
  const to = owner(ticket);
  if (!to) return;

  await sendMail({
    to: to.email,
    subject: `[${ticket.ticketNumber}] Your ticket has been resolved`,
    heading: 'Ticket resolved',
    body: `Hi ${escapeHtml(to.name)}, our team has marked <b>${escapeHtml(ticket.title)}</b> as resolved.
      If the issue is still there, just reply with a comment and we will pick it up again.`,
    ctaUrl: ticketUrl(ticket),
  });
}

async function onComment({ ticket, actor, comment }) {
  const to = owner(ticket);
  if (!to || actor.role !== ROLES.ADMIN) return;

  await sendMail({
    to: to.email,
    subject: `[${ticket.ticketNumber}] New reply from support`,
    heading: `${actor.name} replied to your ticket`,
    body: `<i>"${escapeHtml(comment.message.slice(0, 300))}"</i>`,
    ctaUrl: ticketUrl(ticket),
  });
}

module.exports = function registerEmailListener(bus) {
  bus.subscribe(EVENTS.STATUS_CHANGED, onStatusChanged, 'email');
  bus.subscribe(EVENTS.TICKET_RESOLVED, onResolved, 'email');
  bus.subscribe(EVENTS.COMMENT_ADDED, onComment, 'email');
};
