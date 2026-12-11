/**
 * Parses page, limit, and sort query parameters safely with bounded limits.
 */
function parsePagination(query = {}, allowedSortFields = ['createdAt'], defaultSort = '-createdAt') {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(query.limit, 10) || 20));
  const skip = (page - 1) * limit;

  let sort = defaultSort;
  if (typeof query.sort === 'string' && query.sort.trim()) {
    const raw = query.sort.trim();
    const desc = raw.startsWith('-');
    const field = desc ? raw.slice(1) : raw;
    if (allowedSortFields.includes(field)) {
      sort = desc ? `-${field}` : field;
    }
  }

  return { page, limit, skip, sort };
}

function buildPaginatedResponse(items, total, page, limit) {
  const totalPages = Math.max(1, Math.ceil(total / limit));
  return {
    items,
    pagination: {
      total,
      page,
      limit,
      totalPages,
      hasNextPage: page < totalPages,
      hasPrevPage: page > 1,
    },
  };
}

module.exports = {
  parsePagination,
  buildPaginatedResponse,
};
