const router = require('express').Router();
const mongoose = require('mongoose');
const authRoutes = require('./auth.routes');
const ticketRoutes = require('./ticket.routes');
const controller = require('../controllers/misc.controller');
const validate = require('../middlewares/validate');
const schemas = require('../validators/misc.validator');
const { authenticate, authorize } = require('../middlewares/auth');
const { ROLES } = require('../config/constants');

router.get('/health', (req, res) => {
  const dbUp = mongoose.connection.readyState === 1;
  res.status(dbUp ? 200 : 503).json({
    success: dbUp,
    status: dbUp ? 'ok' : 'degraded',
    database: dbUp ? 'connected' : 'disconnected',
    uptime: Math.round(process.uptime()),
    timestamp: new Date().toISOString(),
  });
});

router.use('/auth', authRoutes);
router.use('/tickets', ticketRoutes);

router.get('/dashboard/stats', authenticate, controller.dashboardStats);

router.get('/notifications', authenticate, validate(schemas.listNotifications), controller.listNotifications);
router.patch('/notifications/read-all', authenticate, controller.markAllNotificationsRead);
router.patch('/notifications/:id/read', authenticate, validate(schemas.idOnly), controller.markNotificationRead);

router.get('/users', authenticate, authorize(ROLES.ADMIN), validate(schemas.listUsers), controller.listUsers);
router.patch(
  '/users/:id/status',
  authenticate,
  authorize(ROLES.ADMIN),
  validate(schemas.setUserStatus),
  controller.setUserStatus
);

module.exports = router;
