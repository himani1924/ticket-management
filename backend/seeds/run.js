const { pool } = require('../src/db');

const USERS = [
  {
    id: '00000000-0000-0000-0000-000000000001',
    name: 'Alice Admin',
    email: 'alice@example.com',
  },
  {
    id: '00000000-0000-0000-0000-000000000002',
    name: 'Bob Support',
    email: 'bob@example.com',
  },
  {
    id: '00000000-0000-0000-0000-000000000003',
    name: 'Carol Agent',
    email: 'carol@example.com',
  },
  {
    id: '00000000-0000-0000-0000-000000000004',
    name: 'Dave Engineer',
    email: 'dave@example.com',
  },
  {
    id: '00000000-0000-0000-0000-000000000005',
    name: 'Eve Manager',
    email: 'eve@example.com',
  },
];

const TICKETS = [
  {
    title: 'Cannot reset password',
    description: 'User reports password reset email never arrives.',
    priority: 'High',
    status: 'Open',
    assignedTo: USERS[1].id,
    createdBy: USERS[0].id,
    comments: [
      { message: 'Reproduced on staging — mail queue shows deferred delivery.', createdBy: USERS[1].id },
      { message: 'Escalated to infrastructure team.', createdBy: USERS[0].id },
    ],
  },
  {
    title: 'Dashboard loading slowly',
    description: 'Dashboard takes over 10 seconds to load for large accounts.',
    priority: 'Medium',
    status: 'In Progress',
    assignedTo: USERS[2].id,
    createdBy: USERS[0].id,
    comments: [
      { message: 'Profiling shows N+1 queries on activity feed.', createdBy: USERS[2].id },
      { message: 'Working on batching API calls.', createdBy: USERS[2].id },
      { message: 'ETA: end of sprint.', createdBy: USERS[4].id },
    ],
  },
  {
    title: 'Export CSV missing columns',
    description: 'Exported CSV is missing the status column.',
    priority: 'Low',
    status: 'Resolved',
    assignedTo: USERS[1].id,
    createdBy: USERS[2].id,
    comments: [
      { message: 'Root cause: column mapping omitted in export serializer.', createdBy: USERS[1].id },
      { message: 'Fix deployed to staging; awaiting QA sign-off.', createdBy: USERS[1].id },
    ],
  },
  {
    title: 'Typo on login page',
    description: 'Button label says "Sing in" instead of "Sign in".',
    priority: 'Low',
    status: 'Closed',
    assignedTo: USERS[2].id,
    createdBy: USERS[0].id,
    comments: [{ message: 'Copy fix merged and verified in production.', createdBy: USERS[2].id }],
  },
  {
    title: 'Duplicate charge on invoice',
    description: 'Customer billed twice for the same subscription period.',
    priority: 'High',
    status: 'Cancelled',
    assignedTo: null,
    createdBy: USERS[1].id,
    comments: [
      { message: 'Customer issued refund; ticket no longer actionable.', createdBy: USERS[4].id },
    ],
  },
  {
    title: 'Mobile app crashes on launch',
    description: 'iOS app crashes immediately after splash screen on iOS 18.',
    priority: 'High',
    status: 'Open',
    assignedTo: USERS[3].id,
    createdBy: USERS[0].id,
    comments: [
      { message: 'Crash log points to nil delegate in AppDelegate.', createdBy: USERS[3].id },
      { message: 'Need device logs from customer.', createdBy: USERS[1].id },
    ],
  },
  {
    title: 'Webhook retries failing',
    description: 'Outbound webhooks return 500 and are not retried.',
    priority: 'Medium',
    status: 'In Progress',
    assignedTo: USERS[1].id,
    createdBy: USERS[2].id,
    comments: [
      { message: 'Retry policy config was disabled after last deploy.', createdBy: USERS[1].id },
    ],
  },
  {
    title: 'Dark mode contrast issue',
    description: 'Secondary text is hard to read in dark mode.',
    priority: 'Low',
    status: 'Open',
    assignedTo: null,
    createdBy: USERS[1].id,
    comments: [
      { message: 'WCAG contrast ratio fails on muted labels.', createdBy: USERS[2].id },
      { message: 'Design team reviewing palette tokens.', createdBy: USERS[4].id },
    ],
  },
  {
    title: 'API rate limit too aggressive',
    description: 'Integrations hit 429 errors during bulk sync operations.',
    priority: 'Medium',
    status: 'Resolved',
    assignedTo: USERS[3].id,
    createdBy: USERS[4].id,
    comments: [
      { message: 'Raised burst limit for partner API keys.', createdBy: USERS[3].id },
      { message: 'Monitoring shows 429s dropped to zero.', createdBy: USERS[3].id },
    ],
  },
  {
    title: 'Seat license count mismatch',
    description: 'Admin panel shows 12 seats used but billing shows 10.',
    priority: 'High',
    status: 'Open',
    assignedTo: USERS[4].id,
    createdBy: USERS[0].id,
    comments: [
      { message: 'Likely stale cache in license service.', createdBy: USERS[4].id },
      { message: 'Requested DB snapshot from ops.', createdBy: USERS[0].id },
      { message: 'Investigating orphaned seat records.', createdBy: USERS[3].id },
    ],
  },
];

async function seed() {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    for (const user of USERS) {
      await client.query(
        `INSERT INTO users (id, name, email)
         VALUES ($1, $2, $3)
         ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, email = EXCLUDED.email`,
        [user.id, user.name, user.email]
      );
    }

    const ticketCount = await client.query('SELECT COUNT(*)::int AS count FROM tickets');
    if (ticketCount.rows[0].count === 0) {
      for (const ticket of TICKETS) {
        const result = await client.query(
          `INSERT INTO tickets (title, description, priority, status, assigned_to, created_by)
           VALUES ($1, $2, $3, $4, $5, $6)
           RETURNING id`,
          [
            ticket.title,
            ticket.description,
            ticket.priority,
            ticket.status,
            ticket.assignedTo,
            ticket.createdBy,
          ]
        );

        const ticketId = result.rows[0].id;
        for (const comment of ticket.comments) {
          await client.query(
            `INSERT INTO comments (ticket_id, message, created_by)
             VALUES ($1, $2, $3)`,
            [ticketId, comment.message, comment.createdBy]
          );
        }
      }
    }

    await client.query('COMMIT');
    console.log('Seed data applied.');
    console.log(`  Users:   ${USERS.length}`);
    console.log(`  Tickets: ${TICKETS.length} (if newly seeded)`);
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
