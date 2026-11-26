const { Joi } = require('./common');

const email = Joi.string().trim().lowercase().email().max(254);

// At least 8 chars with one letter and one number. Strict enough to stop
// "password" / "12345678" without annoying people.
const password = Joi.string()
  .min(8)
  .max(72) // bcrypt ignores anything past 72 bytes
  .pattern(/^(?=.*[A-Za-z])(?=.*\d).+$/)
  .messages({ 'string.pattern.base': 'Password must contain at least one letter and one number' });

const name = Joi.string().trim().min(2).max(50);

const register = {
  body: Joi.object({
    name: name.required(),
    email: email.required(),
    password: password.required(),
  }),
};

const login = {
  body: Joi.object({
    email: email.required(),
    password: Joi.string().max(72).required(),
  }),
};

const updateProfile = {
  body: Joi.object({ name: name.required() }),
};

const changePassword = {
  body: Joi.object({
    currentPassword: Joi.string().max(72).required(),
    newPassword: password
      .required()
      .invalid(Joi.ref('currentPassword'))
      .messages({ 'any.invalid': 'New password must be different from the current one' }),
  }),
};

module.exports = { register, login, updateProfile, changePassword };
