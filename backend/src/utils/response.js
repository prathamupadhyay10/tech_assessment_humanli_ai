// Every successful response has the same shape:
// { success: true, message?, data, meta? }
const sendSuccess = (res, { status = 200, message, data = null, meta } = {}) => {
  const body = { success: true };
  if (message) body.message = message;
  body.data = data;
  if (meta) body.meta = meta;
  return res.status(status).json(body);
};

module.exports = { sendSuccess };
