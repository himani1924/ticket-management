const config = require('../config');
const { query } = require('../db');
const { NotFoundError } = require('../errors');

async function resolveCurrentUserId(headerUserId) {
  const userId = headerUserId || config.defaultUserId;
  const result = await query('SELECT id FROM users WHERE id = $1', [userId]);
  if (result.rows.length === 0) {
    throw new NotFoundError('Current user not found');
  }
  return userId;
}

function currentUserMiddleware(req, res, next) {
  if (req.method === 'GET') {
    return next();
  }

  resolveCurrentUserId(req.get('X-User-Id'))
    .then((userId) => {
      req.currentUserId = userId;
      next();
    })
    .catch(next);
}

module.exports = { currentUserMiddleware, resolveCurrentUserId };
