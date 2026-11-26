const router = require('express').Router();
const controller = require('../controllers/ticket.controller');
const validate = require('../middlewares/validate');
const schemas = require('../validators/ticket.validator');
const { addComment } = require('../validators/misc.validator');
const { authenticate, authorize } = require('../middlewares/auth');
const { ROLES } = require('../config/constants');

const adminOnly = authorize(ROLES.ADMIN);

router.use(authenticate);

router
  .route('/')
  .get(validate(schemas.listTickets), controller.list)
  .post(validate(schemas.createTicket), controller.create);

router
  .route('/:id')
  .get(validate(schemas.ticketId), controller.getOne)
  .patch(validate(schemas.updateTicket), controller.update)
  .delete(validate(schemas.ticketId), controller.remove);

// Ticket workflow is controlled by the support team only.
router.patch('/:id/status', adminOnly, validate(schemas.changeStatus), controller.changeStatus);
router.patch('/:id/priority', adminOnly, validate(schemas.changePriority), controller.changePriority);
router.patch('/:id/assign', adminOnly, validate(schemas.assignTicket), controller.assign);

router
  .route('/:id/comments')
  .get(validate(schemas.ticketId), controller.listComments)
  .post(validate(addComment), controller.addComment);

router.get('/:id/activity', validate(schemas.ticketId), controller.activity);

module.exports = router;
