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
];

async function seed() {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    for (const user of USERS) {
      await client.query(
        `INSERT INTO users (id, name, email)
         VALUES ($1, $2, $3)
         ON CONFLICT (id) DO NOTHING`,
        [user.id, user.name, user.email]
      );
    }

    const ticketCount = await client.query('SELECT COUNT(*)::int AS count FROM tickets');
    if (ticketCount.rows[0].count === 0) {
      const tickets = [
        {
          title: 'Cannot reset password',
          description: 'User reports password reset email never arrives.',
          priority: 'High',
          status: 'Open',
          assignedTo: USERS[1].id,
          createdBy: USERS[0].id,
        },
        {
          title: 'Dashboard loading slowly',
          description: 'Dashboard takes over 10 seconds to load for large accounts.',
          priority: 'Medium',
          status: 'In Progress',
          assignedTo: USERS[2].id,
          createdBy: USERS[0].id,
        },
        {
          title: 'Export CSV missing columns',
          description: 'Exported CSV is missing the status column.',
          priority: 'Low',
          status: 'Resolved',
          assignedTo: USERS[1].id,
          createdBy: USERS[2].id,
        },
        {
          title: 'Typo on login page',
          description: 'Button label says "Sing in" instead of "Sign in".',
          priority: 'Low',
          status: 'Closed',
          assignedTo: USERS[2].id,
          createdBy: USERS[0].id,
        },
        {
          title: 'Duplicate charge on invoice',
          description: 'Customer billed twice for the same subscription period.',
          priority: 'High',
          status: 'Cancelled',
          assignedTo: null,
          createdBy: USERS[1].id,
        },
        {
          title: 'Mobile app crashes on launch',
          description: 'iOS app crashes immediately after splash screen on iOS 18.',
          priority: 'High',
          status: 'Open',
          assignedTo: USERS[2].id,
          createdBy: USERS[0].id,
        },
        {
          title: 'Webhook retries failing',
          description: 'Outbound webhooks return 500 and are not retried.',
          priority: 'Medium',
          status: 'In Progress',
          assignedTo: USERS[1].id,
          createdBy: USERS[2].id,
        },
        {
          title: 'Dark mode contrast issue',
          description: 'Secondary text is hard to read in dark mode.',
          priority: 'Low',
          status: 'Open',
          assignedTo: null,
          createdBy: USERS[1].id,
        },
      ];

      for (const ticket of tickets) {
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
        await client.query(
          `INSERT INTO comments (ticket_id, message, created_by)
           VALUES ($1, $2, $3), ($1, $4, $5)`,
          [
            ticketId,
            'Initial triage note added.',
            ticket.createdBy,
            'Following up with the customer.',
            ticket.assignedTo || ticket.createdBy,
          ]
        );
      }
    }

    await client.query('COMMIT');
    console.log('Seed data applied.');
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
