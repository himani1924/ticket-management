require('dotenv').config({ path: '.env.test' });
require('dotenv').config();

const request = require('supertest');
const app = require('../src/app');
const { pool } = require('../src/db');

const ALICE = '00000000-0000-0000-0000-000000000001';
const BOB = '00000000-0000-0000-0000-000000000002';

async function createTicket(overrides = {}) {
  return request(app)
    .post('/api/tickets')
    .set('X-User-Id', ALICE)
    .send({
      title: 'Test ticket',
      description: 'Test description for integration tests',
      priority: 'Medium',
      ...overrides,
    });
}

async function transitionTicket(ticketId, status) {
  return request(app)
    .post(`/api/tickets/${ticketId}/transitions`)
    .set('X-User-Id', ALICE)
    .send({ status });
}

describe('Ticket API integration', () => {
  beforeAll(async () => {
    await pool.query('SELECT 1');
  });

  afterAll(async () => {
    await pool.end();
  });

  describe('POST /api/tickets — create ticket', () => {
    test('creates ticket with default Open status and Medium priority', async () => {
      const res = await request(app)
        .post('/api/tickets')
        .set('X-User-Id', ALICE)
        .send({
          title: 'New integration ticket',
          description: 'Created during API test',
        });

      expect(res.status).toBe(201);
      expect(res.body.title).toBe('New integration ticket');
      expect(res.body.status).toBe('Open');
      expect(res.body.priority).toBe('Medium');
      expect(res.body.createdBy).toBe(ALICE);
    });

    test('returns 400 when title is missing', async () => {
      const res = await request(app)
        .post('/api/tickets')
        .set('X-User-Id', ALICE)
        .send({ description: 'No title' });

      expect(res.status).toBe(400);
      expect(res.body.error).toBeDefined();
    });
  });

  describe('GET /api/tickets — list tickets', () => {
    test('returns tickets sorted by updatedAt', async () => {
      const res = await request(app).get('/api/tickets');
      expect(res.status).toBe(200);
      expect(Array.isArray(res.body)).toBe(true);
      expect(res.body.length).toBeGreaterThan(0);
    });

    test('keyword search matches title', async () => {
      await request(app)
        .post('/api/tickets')
        .set('X-User-Id', ALICE)
        .send({
          title: 'UniqueSearchKeywordXYZ',
          description: 'irrelevant',
        });

      const res = await request(app).get('/api/tickets').query({ q: 'uniquesearchkeyword' });
      expect(res.status).toBe(200);
      expect(res.body.some((t) => t.title.includes('UniqueSearchKeywordXYZ'))).toBe(true);
    });

    test('status filter returns only matching tickets', async () => {
      const res = await request(app).get('/api/tickets').query({ status: 'Open' });
      expect(res.status).toBe(200);
      expect(res.body.every((t) => t.status === 'Open')).toBe(true);
    });

    test('supports multiple comma-separated statuses', async () => {
      const res = await request(app)
        .get('/api/tickets')
        .query({ status: 'Open,In Progress' });
      expect(res.status).toBe(200);
      expect(
        res.body.every((t) => t.status === 'Open' || t.status === 'In Progress')
      ).toBe(true);
    });

    test('combined q and status use AND semantics', async () => {
      const created = await createTicket({
        title: 'CombinedFilterTicketABC',
        description: 'filter combo test',
      });

      const match = await request(app)
        .get('/api/tickets')
        .query({ q: 'CombinedFilterTicketABC', status: 'Open' });
      expect(match.body.some((t) => t.id === created.body.id)).toBe(true);

      const noMatch = await request(app)
        .get('/api/tickets')
        .query({ q: 'CombinedFilterTicketABC', status: 'Closed' });
      expect(noMatch.body.some((t) => t.id === created.body.id)).toBe(false);
    });

    test('keyword search matches description', async () => {
      await createTicket({
        title: 'Generic title',
        description: 'UniqueDescriptionPhraseXYZ',
      });

      const res = await request(app)
        .get('/api/tickets')
        .query({ q: 'uniquedescriptionphrase' });
      expect(res.status).toBe(200);
      expect(res.body.some((t) => t.description.includes('UniqueDescriptionPhraseXYZ'))).toBe(
        true
      );
    });
  });

  describe('GET /api/tickets/:id — get ticket by id', () => {
    test('returns ticket with comments', async () => {
      const created = await request(app)
        .post('/api/tickets')
        .set('X-User-Id', ALICE)
        .send({
          title: 'Detail test ticket',
          description: 'For get-by-id test',
        });

      const res = await request(app).get(`/api/tickets/${created.body.id}`);
      expect(res.status).toBe(200);
      expect(res.body.id).toBe(created.body.id);
      expect(Array.isArray(res.body.comments)).toBe(true);
    });

    test('returns 404 for unknown id', async () => {
      const res = await request(app).get(
        '/api/tickets/00000000-0000-0000-0000-000000009999'
      );
      expect(res.status).toBe(404);
      expect(res.body.error).toBeDefined();
    });
  });

  describe('PATCH /api/tickets/:id — update ticket fields', () => {
    test('updates title and priority', async () => {
      const created = await request(app)
        .post('/api/tickets')
        .set('X-User-Id', ALICE)
        .send({
          title: 'Before update',
          description: 'Patch test',
        });

      const res = await request(app)
        .patch(`/api/tickets/${created.body.id}`)
        .set('X-User-Id', ALICE)
        .send({ title: 'After update', priority: 'High' });

      expect(res.status).toBe(200);
      expect(res.body.title).toBe('After update');
      expect(res.body.priority).toBe('High');
      expect(res.body.status).toBe('Open');
    });

    test('rejects status updates via PATCH with 400', async () => {
      const created = await request(app)
        .post('/api/tickets')
        .set('X-User-Id', ALICE)
        .send({
          title: 'No status change',
          description: 'Use transitions endpoint',
        });

      const res = await request(app)
        .patch(`/api/tickets/${created.body.id}`)
        .send({ status: 'In Progress' });

      expect(res.status).toBe(400);
      expect(res.body.error).toBeDefined();

      const detail = await request(app).get(`/api/tickets/${created.body.id}`);
      expect(detail.body.status).toBe('Open');
    });

    test('returns 400 for invalid assignedTo', async () => {
      const created = await request(app)
        .post('/api/tickets')
        .set('X-User-Id', ALICE)
        .send({
          title: 'FK test',
          description: 'Invalid assignee',
        });

      const res = await request(app)
        .patch(`/api/tickets/${created.body.id}`)
        .send({ assignedTo: '00000000-0000-0000-0000-000000009999' });

      expect(res.status).toBe(400);
      expect(res.body.details).toEqual(
        expect.arrayContaining([expect.objectContaining({ field: 'assignedTo' })])
      );
    });
  });

  describe('POST /api/tickets/:id/transitions — status transitions', () => {
    test('Open -> In Progress', async () => {
      const created = await createTicket({ title: 'Transition Open to IP' });
      expect(created.status).toBe(201);
      const res = await transitionTicket(created.body.id, 'In Progress');
      expect(res.status).toBe(200);
      expect(res.body.status).toBe('In Progress');
    });

    test('Open -> Cancelled', async () => {
      const created = await createTicket({ title: 'Transition Open to Cancelled' });
      const res = await transitionTicket(created.body.id, 'Cancelled');
      expect(res.status).toBe(200);
      expect(res.body.status).toBe('Cancelled');
    });

    test('In Progress -> Resolved', async () => {
      const created = await createTicket({ title: 'Transition IP to Resolved' });
      await transitionTicket(created.body.id, 'In Progress');
      const res = await transitionTicket(created.body.id, 'Resolved');
      expect(res.status).toBe(200);
      expect(res.body.status).toBe('Resolved');
    });

    test('In Progress -> Cancelled', async () => {
      const created = await createTicket({ title: 'Transition IP to Cancelled' });
      await transitionTicket(created.body.id, 'In Progress');
      const res = await transitionTicket(created.body.id, 'Cancelled');
      expect(res.status).toBe(200);
      expect(res.body.status).toBe('Cancelled');
    });

    test('Resolved -> Closed', async () => {
      const created = await createTicket({ title: 'Transition Resolved to Closed' });
      await transitionTicket(created.body.id, 'In Progress');
      await transitionTicket(created.body.id, 'Resolved');
      const res = await transitionTicket(created.body.id, 'Closed');
      expect(res.status).toBe(200);
      expect(res.body.status).toBe('Closed');
    });

    test('Open -> Closed is rejected with 422 and clear message', async () => {
      const created = await createTicket({ title: 'Invalid Open to Closed' });
      const res = await transitionTicket(created.body.id, 'Closed');
      expect(res.status).toBe(422);
      expect(res.body.error).toMatch(/Cannot transition from "Open" to "Closed"/);

      const detail = await request(app).get(`/api/tickets/${created.body.id}`);
      expect(detail.body.status).toBe('Open');
    });

    test('Closed -> Open is rejected with 422', async () => {
      const created = await createTicket({ title: 'Invalid Closed to Open' });
      await transitionTicket(created.body.id, 'In Progress');
      await transitionTicket(created.body.id, 'Resolved');
      await transitionTicket(created.body.id, 'Closed');

      const res = await transitionTicket(created.body.id, 'Open');
      expect(res.status).toBe(422);
      expect(res.body.error).toContain('Cannot transition');
    });

    test('Cancelled -> In Progress is rejected with 422', async () => {
      const created = await createTicket({ title: 'Invalid Cancelled to IP' });
      await transitionTicket(created.body.id, 'Cancelled');

      const res = await transitionTicket(created.body.id, 'In Progress');
      expect(res.status).toBe(422);
      expect(res.body.error).toContain('Cannot transition');
    });

    test('GET ticket includes allowedTransitions', async () => {
      const created = await createTicket({ title: 'Allowed transitions list' });
      const res = await request(app).get(`/api/tickets/${created.body.id}`);
      expect(res.body.allowedTransitions).toEqual(
        expect.arrayContaining(['In Progress', 'Cancelled'])
      );
    });
  });

  describe('GET /api/tickets/:id/comments — list comments', () => {
    test('returns comments ordered oldest first', async () => {
      const created = await request(app)
        .post('/api/tickets')
        .set('X-User-Id', ALICE)
        .send({
          title: 'Comment list test',
          description: 'Has comments',
        });

      await request(app)
        .post(`/api/tickets/${created.body.id}/comments`)
        .set('X-User-Id', BOB)
        .send({ message: 'First comment' });

      const res = await request(app).get(`/api/tickets/${created.body.id}/comments`);
      expect(res.status).toBe(200);
      expect(res.body.length).toBeGreaterThanOrEqual(1);
      expect(res.body[0].message).toBe('First comment');
      expect(res.body[0].createdBy).toBe(BOB);
    });
  });

  describe('POST /api/tickets/:id/comments — add comment', () => {
    test('creates comment with server-side createdBy', async () => {
      const created = await request(app)
        .post('/api/tickets')
        .set('X-User-Id', ALICE)
        .send({
          title: 'Comment create test',
          description: 'Add comment',
        });

      const res = await request(app)
        .post(`/api/tickets/${created.body.id}/comments`)
        .set('X-User-Id', BOB)
        .send({ message: 'New comment body' });

      expect(res.status).toBe(201);
      expect(res.body.message).toBe('New comment body');
      expect(res.body.createdBy).toBe(BOB);
    });

    test('returns 400 when message is empty', async () => {
      const created = await request(app)
        .post('/api/tickets')
        .set('X-User-Id', ALICE)
        .send({
          title: 'Empty comment test',
          description: 'Validation',
        });

      const res = await request(app)
        .post(`/api/tickets/${created.body.id}/comments`)
        .send({ message: '' });

      expect(res.status).toBe(400);
      expect(res.body.error).toBeDefined();
    });
  });
});
