const DEFAULT_LIMIT = 10;
const MAX_LIMIT = 50;

function getPagination(query = {}) {
  const page = Math.max(parseInt(query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(query.limit, 10) || DEFAULT_LIMIT, 1), MAX_LIMIT);
  return { page, limit, skip: (page - 1) * limit };
}

function buildMeta(total, page, limit) {
  const totalPages = Math.max(Math.ceil(total / limit), 1);
  return {
    total,
    page,
    limit,
    totalPages,
    hasNextPage: page < totalPages,
    hasPrevPage: page > 1,
  };
}

// User input goes into a RegExp for search, so special characters must be escaped
// (otherwise "(" crashes the query and ".*" turns into a ReDoS playground).
const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Works for both populated documents and raw ObjectIds.
const idOf = (ref) => {
  if (!ref) return null;
  if (ref._id) return ref._id.toString();
  return ref.toString();
};

module.exports = { getPagination, buildMeta, escapeRegex, idOf, DEFAULT_LIMIT, MAX_LIMIT };
