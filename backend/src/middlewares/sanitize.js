// Strips keys like "$gt" or "a.b" from user input so nobody can smuggle
// MongoDB operators into a query, e.g. { "email": { "$ne": null } } on login.
// Joi validation catches most of this already; this is the safety net for
// anything that slips through.

const isPlainObject = (value) => Object.prototype.toString.call(value) === '[object Object]';

function clean(value) {
  if (Array.isArray(value)) return value.map(clean);
  if (!isPlainObject(value)) return value;

  return Object.keys(value).reduce((acc, key) => {
    if (key.startsWith('$') || key.includes('.')) return acc;
    acc[key] = clean(value[key]);
    return acc;
  }, {});
}

module.exports = function sanitize(req, res, next) {
  if (req.body) req.body = clean(req.body);
  if (req.params) req.params = clean(req.params);
  if (req.query) req.query = clean(req.query);
  next();
};
