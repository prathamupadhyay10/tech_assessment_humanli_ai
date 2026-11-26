const router = require('express').Router();
const controller = require('../controllers/auth.controller');
const validate = require('../middlewares/validate');
const schemas = require('../validators/auth.validator');
const { authenticate } = require('../middlewares/auth');
const { authLimiter } = require('../middlewares/rateLimiter');

router.post('/register', authLimiter, validate(schemas.register), controller.register);
router.post('/login', authLimiter, validate(schemas.login), controller.login);

router.use(authenticate);
router.get('/me', controller.me);
router.patch('/me', validate(schemas.updateProfile), controller.updateProfile);
router.patch('/change-password', validate(schemas.changePassword), controller.changePassword);

module.exports = router;
