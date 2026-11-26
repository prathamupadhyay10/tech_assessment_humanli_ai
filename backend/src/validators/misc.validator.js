const { Joi, idParam, pagination } = require('./common');
const { ROLES } = require('../config/constants');

const addComment = {
  params: idParam,
  body: Joi.object({
    message: Joi.string().trim().min(1).max(2000).required(),
  }),
};

const listNotifications = {
  query: Joi.object({
    ...pagination,
    unread: Joi.string().valid('true', 'false'),
  }),
};

const listUsers = {
  query: Joi.object({
    ...pagination,
    role: Joi.string().valid(...Object.values(ROLES)),
    search: Joi.string().trim().max(100).allow(''),
  }),
};

const setUserStatus = {
  params: idParam,
  body: Joi.object({ isActive: Joi.boolean().required() }),
};

module.exports = { addComment, listNotifications, listUsers, setUserStatus, idOnly: { params: idParam } };
