const Comment = require('../models/Comment');
const Ticket = require('../models/Ticket');
const ApiError = require('../utils/ApiError');
const { bus, EVENTS } = require('../events');
const { TICKET_STATUS } = require('../config/constants');
const { getTicketOrFail, assertCanView } = require('./ticket.service');

async function listComments(ticketId, user) {
  const ticket = await getTicketOrFail(ticketId);
  assertCanView(ticket, user);

  return Comment.find({ ticket: ticket._id })
    .sort({ createdAt: 1 })
    .populate('author', 'name role');
}

async function addComment(ticketId, message, user) {
  const ticket = await getTicketOrFail(ticketId);
  assertCanView(ticket, user);

  if (ticket.status === TICKET_STATUS.CLOSED) {
    throw ApiError.badRequest('This ticket is closed. It has to be reopened before new comments can be added.');
  }

  const comment = await Comment.create({ ticket: ticket._id, author: user._id, message });
  await comment.populate('author', 'name role');

  // $inc keeps the counter correct even when two people comment at the same moment.
  await Ticket.updateOne(
    { _id: ticket._id },
    { $inc: { commentCount: 1 }, $set: { lastActivityAt: new Date() } }
  );

  bus.publish(EVENTS.COMMENT_ADDED, { ticket, actor: user, comment });
  return comment;
}

module.exports = { listComments, addComment };
