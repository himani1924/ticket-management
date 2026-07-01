const { z } = require('zod');
const { ValidationError } = require('../errors');
const { VALID_STATUSES } = require('../stateMachine');

/**
 * Ticket list query strategy (Core scope)
 *
 * Single parameterized SELECT with optional WHERE clauses:
 *
 * 1. Status filter (`status` query param)
 *    - Uses `t.status = ANY($n)` with a Postgres array bind.
 *    - Hits `tickets_status_index` (B-tree on status) for selective filters.
 *
 * 2. Keyword search (`q` query param)
 *    - Case-insensitive partial match: `title ILIKE $n OR description ILIKE $n`.
 *    - ILIKE with a leading `%` wildcard cannot use a standard B-tree index;
 *      at seed scale (~10–100 rows) a sequential scan is fine.
 *    - Full-text search (GIN/tsvector) is deferred until volume warrants it.
 *
 * 3. Combined filters use AND semantics: (search match) AND (status in list).
 *
 * 4. Results sorted by `updated_at DESC` so recently touched tickets surface first.
 *
 * All user input is passed as query parameters (never interpolated into SQL).
 */

const listTicketsQuerySchema = z.object({
  q: z.string().max(255).optional(),
  status: z.string().optional(),
});

function escapeIlikePattern(value) {
  return value.replace(/[%_\\]/g, '\\$&');
}

function parseStatusFilter(statusParam) {
  if (!statusParam) return [];

  const statuses = statusParam
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  const invalid = statuses.filter((s) => !VALID_STATUSES.includes(s));
  if (invalid.length > 0) {
    throw new ValidationError('Validation failed', [
      { field: 'status', message: `Invalid status: ${invalid.join(', ')}` },
    ]);
  }

  return statuses;
}

function buildTicketListQuery({ q, status }) {
  const conditions = [];
  const params = [];

  const keyword = q?.trim();
  if (keyword) {
    params.push(`%${escapeIlikePattern(keyword)}%`);
    const placeholder = `$${params.length}`;
    conditions.push(`(t.title ILIKE ${placeholder} OR t.description ILIKE ${placeholder})`);
  }

  const statuses = parseStatusFilter(status);
  if (statuses.length > 0) {
    params.push(statuses);
    conditions.push(`t.status = ANY($${params.length})`);
  }

  const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const sql = `
    SELECT t.*,
      au.name AS assigned_name, au.email AS assigned_email,
      cu.name AS creator_name, cu.email AS creator_email
    FROM tickets t
    LEFT JOIN users au ON t.assigned_to = au.id
    JOIN users cu ON t.created_by = cu.id
    ${where}
    ORDER BY t.updated_at DESC
  `;

  return { sql, params };
}

function parseListTicketsQuery(query) {
  const parsed = listTicketsQuerySchema.parse({
    q: query.q,
    status: query.status,
  });

  if (parsed.q != null) {
    const trimmed = parsed.q.trim();
    parsed.q = trimmed.length > 0 ? trimmed : undefined;
  }

  return parsed;
}

module.exports = {
  buildTicketListQuery,
  parseListTicketsQuery,
  escapeIlikePattern,
};
