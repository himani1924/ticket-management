const { z } = require('zod');
const { query } = require('../db');
const { NotFoundError, ValidationError, InvalidTransitionError } = require('../errors');
const { canTransition, VALID_STATUSES } = require('../stateMachine');
const userService = require('./userService');

const PRIORITIES = ['Low', 'Medium', 'High'];

const createTicketSchema = z.object({
  title: z.string().min(1, 'Title is required').max(255),
  description: z.string().min(1, 'Description is required'),
  priority: z.enum(PRIORITIES).optional().default('Medium'),
  assignedTo: z.string().uuid().nullable().optional(),
});

const updateTicketSchema = z
  .object({
    title: z.string().min(1).max(255).optional(),
    description: z.string().min(1).optional(),
    priority: z.enum(PRIORITIES).optional(),
    assignedTo: z.string().uuid().nullable().optional(),
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field is required',
  });

const createCommentSchema = z.object({
  message: z.string().min(1, 'Message is required'),
});

const transitionSchema = z.object({
  status: z.enum(VALID_STATUSES, { message: 'Invalid status value' }),
});

function mapTicket(row) {
  if (!row) return null;
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    priority: row.priority,
    status: row.status,
    assignedTo: row.assigned_to,
    createdBy: row.created_by,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    assignedToUser: row.assigned_name
      ? { id: row.assigned_to, name: row.assigned_name, email: row.assigned_email }
      : null,
    createdByUser: row.creator_name
      ? { id: row.created_by, name: row.creator_name, email: row.creator_email }
      : null,
  };
}

function mapComment(row) {
  if (!row) return null;
  return {
    id: row.id,
    ticketId: row.ticket_id,
    message: row.message,
    createdBy: row.created_by,
    createdAt: row.created_at,
    createdByUser: row.creator_name
      ? { id: row.created_by, name: row.creator_name, email: row.creator_email }
      : null,
  };
}

const ticketSelect = `
  SELECT t.*,
    au.name AS assigned_name, au.email AS assigned_email,
    cu.name AS creator_name, cu.email AS creator_email
  FROM tickets t
  LEFT JOIN users au ON t.assigned_to = au.id
  JOIN users cu ON t.created_by = cu.id
`;

async function validateAssignedTo(assignedTo) {
  if (assignedTo == null) return;
  const exists = await userService.userExists(assignedTo);
  if (!exists) {
    throw new ValidationError('Validation failed', [
      { field: 'assignedTo', message: 'User not found' },
    ]);
  }
}

async function listTickets({ q, status }) {
  const conditions = [];
  const params = [];

  if (q) {
    params.push(`%${q}%`);
    conditions.push(`(t.title ILIKE $${params.length} OR t.description ILIKE $${params.length})`);
  }

  if (status) {
    const statuses = status.split(',').map((s) => s.trim()).filter(Boolean);
    const invalid = statuses.filter((s) => !VALID_STATUSES.includes(s));
    if (invalid.length > 0) {
      throw new ValidationError('Validation failed', [
        { field: 'status', message: `Invalid status: ${invalid.join(', ')}` },
      ]);
    }
    if (statuses.length > 0) {
      params.push(statuses);
      conditions.push(`t.status = ANY($${params.length})`);
    }
  }

  const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const result = await query(
    `${ticketSelect} ${where} ORDER BY t.updated_at DESC`,
    params
  );
  return result.rows.map(mapTicket);
}

async function getTicketById(id, includeComments = false) {
  const result = await query(`${ticketSelect} WHERE t.id = $1`, [id]);
  const ticket = mapTicket(result.rows[0]);
  if (!ticket) {
    throw new NotFoundError('Ticket not found');
  }

  if (includeComments) {
    ticket.comments = await listComments(id);
  }
  return ticket;
}

async function createTicket(data, createdBy) {
  const parsed = createTicketSchema.parse(data);
  await validateAssignedTo(parsed.assignedTo ?? null);

  const result = await query(
    `INSERT INTO tickets (title, description, priority, status, assigned_to, created_by)
     VALUES ($1, $2, $3, 'Open', $4, $5)
     RETURNING id`,
    [parsed.title, parsed.description, parsed.priority, parsed.assignedTo ?? null, createdBy]
  );
  return getTicketById(result.rows[0].id);
}

async function updateTicket(id, data) {
  await getTicketById(id);
  const parsed = updateTicketSchema.parse(data);

  if (parsed.assignedTo !== undefined) {
    await validateAssignedTo(parsed.assignedTo);
  }

  const fields = [];
  const params = [];
  let idx = 1;

  const setField = (column, value) => {
    fields.push(`${column} = $${idx}`);
    params.push(value);
    idx += 1;
  };

  if (parsed.title !== undefined) setField('title', parsed.title);
  if (parsed.description !== undefined) setField('description', parsed.description);
  if (parsed.priority !== undefined) setField('priority', parsed.priority);
  if (parsed.assignedTo !== undefined) setField('assigned_to', parsed.assignedTo);

  setField('updated_at', new Date());

  params.push(id);
  await query(`UPDATE tickets SET ${fields.join(', ')} WHERE id = $${idx}`, params);
  return getTicketById(id);
}

async function transitionTicket(id, data) {
  const existing = await getTicketById(id);
  const parsed = transitionSchema.parse(data);

  if (!canTransition(existing.status, parsed.status)) {
    throw new InvalidTransitionError(
      `Cannot transition from "${existing.status}" to "${parsed.status}"`
    );
  }

  await query(
    `UPDATE tickets SET status = $1, updated_at = $2 WHERE id = $3`,
    [parsed.status, new Date(), id]
  );
  return getTicketById(id);
}

async function listComments(ticketId) {
  await getTicketById(ticketId);
  const result = await query(
    `SELECT c.*, u.name AS creator_name, u.email AS creator_email
     FROM comments c
     JOIN users u ON c.created_by = u.id
     WHERE c.ticket_id = $1
     ORDER BY c.created_at ASC`,
    [ticketId]
  );
  return result.rows.map(mapComment);
}

async function createComment(ticketId, data, createdBy) {
  const parsed = createCommentSchema.parse(data);
  await getTicketById(ticketId);

  const result = await query(
    `INSERT INTO comments (ticket_id, message, created_by)
     VALUES ($1, $2, $3)
     RETURNING id`,
    [ticketId, parsed.message, createdBy]
  );

  const commentResult = await query(
    `SELECT c.*, u.name AS creator_name, u.email AS creator_email
     FROM comments c
     JOIN users u ON c.created_by = u.id
     WHERE c.id = $1`,
    [result.rows[0].id]
  );
  return mapComment(commentResult.rows[0]);
}

module.exports = {
  PRIORITIES,
  VALID_STATUSES,
  listTickets,
  getTicketById,
  createTicket,
  updateTicket,
  transitionTicket,
  listComments,
  createComment,
};
