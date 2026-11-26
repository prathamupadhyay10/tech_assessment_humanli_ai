const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const ticketService = require('../services/ticket.service');
const commentService = require('../services/comment.service');

exports.list = asyncHandler(async (req, res) => {
  const { tickets, meta } = await ticketService.listTickets(req.query, req.user);
  sendSuccess(res, { data: tickets, meta });
});

exports.create = asyncHandler(async (req, res) => {
  const ticket = await ticketService.createTicket(req.body, req.user);
  sendSuccess(res, { status: 201, message: 'Ticket created', data: ticket });
});

exports.getOne = asyncHandler(async (req, res) => {
  const ticket = await ticketService.getTicket(req.params.id, req.user);
  sendSuccess(res, { data: ticket });
});

exports.update = asyncHandler(async (req, res) => {
  const ticket = await ticketService.updateTicket(req.params.id, req.body, req.user);
  sendSuccess(res, { message: 'Ticket updated', data: ticket });
});

exports.remove = asyncHandler(async (req, res) => {
  await ticketService.deleteTicket(req.params.id, req.user);
  sendSuccess(res, { message: 'Ticket deleted' });
});

exports.changeStatus = asyncHandler(async (req, res) => {
  const ticket = await ticketService.changeStatus(req.params.id, req.body.status, req.user);
  sendSuccess(res, { message: 'Status updated', data: ticket });
});

exports.changePriority = asyncHandler(async (req, res) => {
  const ticket = await ticketService.changePriority(req.params.id, req.body.priority, req.user);
  sendSuccess(res, { message: 'Priority updated', data: ticket });
});

exports.assign = asyncHandler(async (req, res) => {
  const ticket = await ticketService.assignTicket(req.params.id, req.body.assignedTo, req.user);
  sendSuccess(res, { message: ticket.assignedTo ? 'Ticket assigned' : 'Ticket unassigned', data: ticket });
});

exports.activity = asyncHandler(async (req, res) => {
  const activity = await ticketService.getActivity(req.params.id, req.user);
  sendSuccess(res, { data: activity });
});

exports.listComments = asyncHandler(async (req, res) => {
  const comments = await commentService.listComments(req.params.id, req.user);
  sendSuccess(res, { data: comments });
});

exports.addComment = asyncHandler(async (req, res) => {
  const comment = await commentService.addComment(req.params.id, req.body.message, req.user);
  sendSuccess(res, { status: 201, message: 'Comment added', data: comment });
});
