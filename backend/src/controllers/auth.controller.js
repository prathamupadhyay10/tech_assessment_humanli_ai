const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const authService = require('../services/auth.service');

exports.register = asyncHandler(async (req, res) => {
  const { user, token } = await authService.register(req.body);
  sendSuccess(res, { status: 201, message: 'Account created successfully', data: { user, token } });
});

exports.login = asyncHandler(async (req, res) => {
  const { user, token } = await authService.login(req.body);
  sendSuccess(res, { message: 'Logged in successfully', data: { user, token } });
});

exports.me = asyncHandler(async (req, res) => {
  sendSuccess(res, { data: { user: req.user } });
});

exports.updateProfile = asyncHandler(async (req, res) => {
  const user = await authService.updateProfile(req.user, req.body);
  sendSuccess(res, { message: 'Profile updated', data: { user } });
});

exports.changePassword = asyncHandler(async (req, res) => {
  const { user, token } = await authService.changePassword(req.user._id, req.body);
  sendSuccess(res, { message: 'Password changed successfully', data: { user, token } });
});
