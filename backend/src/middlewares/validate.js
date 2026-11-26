const ApiError = require('../utils/ApiError');

const JOI_OPTIONS = {
  abortEarly: false, // report every problem at once, not just the first
  stripUnknown: true, // silently drop fields we don't expect (e.g. role, createdBy)
  convert: true,
};

/**
 * validate({ body, query, params }) — each key is an optional Joi schema.
 * On success the validated + sanitized value replaces the original.
 */
const validate = (schemas) => (req, res, next) => {
  const errors = [];

  ['params', 'query', 'body'].forEach((part) => {
    if (!schemas[part]) return;
    const { error, value } = schemas[part].validate(req[part] || {}, JOI_OPTIONS);
    if (error) {
      error.details.forEach((detail) => {
        errors.push({
          field: detail.path.join('.') || part,
          message: detail.message.replace(/"/g, ''),
        });
      });
    } else {
      req[part] = value;
    }
  });

  if (errors.length) return next(ApiError.badRequest('Validation failed', errors));
  return next();
};

module.exports = validate;
