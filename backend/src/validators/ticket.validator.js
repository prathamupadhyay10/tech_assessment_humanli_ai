const { Joi, objectId, idParam, pagination } = require('./common');
const {
  TICKET_STATUS,
  TICKET_PRIORITY,
  TICKET_CATEGORY,
} = require('../config/constants');

const status = Joi.string().valid(...Object.values(TICKET_STATUS));
const priority = Joi.string().valid(...Object.values(TICKET_PRIORITY));
const category = Joi.string().valid(...Object.values(TICKET_CATEGORY));

const title = Joi.string().trim().min(5).max(120);
const description = Joi.string().trim().min(10).max(5000);

const createTicket = {
  body: Joi.object({
    title: title.required(),
    description: description.required(),
    category: category.default(TICKET_CATEGORY.GENERAL),
    priority: priority.default(TICKET_PRIORITY.MEDIUM),
  }),
};

const updateTicket = {
  params: idParam,
  body: Joi.object({ title, description, category, priority })
    .min(1)
    .messages({ 'object.min': 'Provide at least one field to update' }),
};

const listTickets = {
  query: Joi.object({
    ...pagination,
    status,
    priority,
    category,
    search: Joi.string().trim().max(100).allow(''),
    createdBy: objectId,
    assignedTo: Joi.alternatives().try(objectId, Joi.string().valid('me', 'unassigned')),
    sortBy: Joi.string()
      .valid('createdAt', 'updatedAt', 'lastActivityAt', 'priority', 'status', 'title')
      .default('createdAt'),
    order: Joi.string().valid('asc', 'desc').default('desc'),
  }),
};

const changeStatus = {
  params: idParam,
  body: Joi.object({ status: status.required() }),
};

const changePriority = {
  params: idParam,
  body: Joi.object({ priority: priority.required() }),
};

const assignTicket = {
  params: idParam,
  // null = unassign
  body: Joi.object({ assignedTo: objectId.allow(null).required() }),
};

const ticketId = { params: idParam };

module.exports = {
  createTicket,
  updateTicket,
  listTickets,
  changeStatus,
  changePriority,
  assignTicket,
  ticketId,
};
