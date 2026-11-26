const jwt = require('jsonwebtoken');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const config = require('../config/env');

const authenticate = asyncHandler(async (req, res, next) => {
  const [scheme, token] = (req.headers.authorization || '').split(' ');
  if (scheme !== 'Bearer' || !token) throw ApiError.unauthorized();

  let payload;
  try {
    payload = jwt.verify(token, config.jwt.secret);
  } catch (err) {
    throw ApiError.unauthorized(
      err.name === 'TokenExpiredError' ? 'Your session has expired, please log in again' : 'Invalid token'
    );
  }

  // Load the user on every request instead of trusting the role inside the token,
  // so a deactivated user or a changed role takes effect immediately.
  const user = await User.findById(payload.sub).select('+passwordChangedAt');
  if (!user || !user.isActive) throw ApiError.unauthorized('Account not found or disabled');

  // Token issued before the last password change is no longer valid.
  // (1s of slack because iat is rounded down to whole seconds.)
  if (user.passwordChangedAt && payload.iat * 1000 < user.passwordChangedAt.getTime() - 1000) {
    throw ApiError.unauthorized('Password was changed recently, please log in again');
  }

  req.user = user;
  next();
});

const authorize = (...roles) => (req, res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    return next(ApiError.forbidden());
  }
  return next();
};

module.exports = { authenticate, authorize };
