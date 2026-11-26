const jwt = require('jsonwebtoken');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const config = require('../config/env');
const { ROLES } = require('../config/constants');

function signToken(user) {
  return jwt.sign({ sub: user._id.toString(), role: user.role }, config.jwt.secret, {
    expiresIn: config.jwt.expiresIn,
  });
}

async function register({ name, email, password }) {
  const exists = await User.exists({ email });
  if (exists) throw ApiError.conflict('An account with this email already exists');

  // Role is never taken from the request body. Admins are created through the
  // seed script, so nobody can sign up as an admin by sending { role: "admin" }.
  const user = await User.create({ name, email, password, role: ROLES.USER });
  return { user, token: signToken(user) };
}

async function login({ email, password }) {
  const user = await User.findOne({ email }).select('+password');

  // Same message for "no such user" and "wrong password" so the endpoint
  // can't be used to find out which emails are registered.
  if (!user || !(await user.comparePassword(password))) {
    throw ApiError.unauthorized('Invalid email or password');
  }
  if (!user.isActive) throw ApiError.forbidden('Your account has been deactivated');

  user.lastLoginAt = new Date();
  await user.save({ validateModifiedOnly: true });

  return { user, token: signToken(user) };
}

async function updateProfile(user, { name }) {
  user.name = name;
  await user.save({ validateModifiedOnly: true });
  return user;
}

async function changePassword(userId, { currentPassword, newPassword }) {
  const user = await User.findById(userId).select('+password');
  if (!(await user.comparePassword(currentPassword))) {
    throw ApiError.badRequest('Current password is incorrect');
  }
  user.password = newPassword;
  await user.save();
  return { user, token: signToken(user) };
}

module.exports = { register, login, updateProfile, changePassword, signToken };
