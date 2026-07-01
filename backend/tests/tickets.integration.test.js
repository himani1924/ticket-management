require('dotenv').config({ path: '.env.test' });
require('dotenv').config();

const request = require('supertest');
const app = require('../src/app');
const { pool } = require('../src/db');

const ALICE = '00000000-0000-0000-0000-000000000001';
const BOB = '00000000-0000-0000-0000-000000000002';

async function createTicket(overrides = {}) {
  const res = await request(app)
    .post('/api/tickets')
    .set('X-User-Id', ALICE)
    .send({
      title: 'Test ticket',
      description: 'Test description for integration tests',
      priority: 'Medium',
      ...overrides,
    });
  return res;
}

async function setStatus(ticketId, status) {
  return request(app)
    .patch(`/api/tickets/${ticketId}`)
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

  describe('state machine transitions', () => {
    test('Open -> In Progress', async () => {
      const created = await createTicket({ title: 'SM Open to IP' });
      expect(created.status).toBe(201);
      const res = await setStatus(created.body.id, 'In Progress');
      expect(res.status).toBe(200);
      expect(res.body.status).toBe('In Progress');
    });

    test('Open -> Cancelled', async () => {
      const created = await createTicket({ title: 'SM Open to Cancelled' });
      const res = await setStatus(created.body.id, 'Cancelled');
      expect(res.status).toBe(200);
      expect(res.body.status).toBe('Cancelled');
    });

    test('In Progress -> Resolved', async () => {
      const created = await createTicket({ title: 'SM IP to Resolved' });
      await setStatus(created.body.id, 'In Progress');
      const res = await setStatus(created.body.id, 'Resolved');
      expect(res.status).toBe(200);
      expect(res.body.status).toBe('Resolved');
    });

    test('In Progress -> Cancelled', async () => {
      const created = await createTicket({ title: 'SM IP to Cancelled' });
      await setStatus(created.body.id, 'In Progress');
      const res = await setStatus(created.body.id, 'Cancelled');
      expect(res.status).toBe(200);
      expect(res.body.status).toBe('Cancelled');
    });

    test('Resolved -> Closed', async () => {
      const created = await createTicket({ title: 'SM Resolved to Closed' });
      await setStatus(created.body.id, 'In Progress');
      await setStatus(created.body.id, 'Resolved');
      const res = await setStatus(created.body.id, 'Closed');
      expect(res.status).toBe(200);
      expect(res.body.status).toBe('Closed');
    });
  });

  describe('invalid transitions', () => {
    test('Open -> Closed is rejected and status unchanged', async () => {
      const created = await createTicket({ title: 'Invalid Open to Closed' });
      const res = await setStatus(created.body.id, 'Closed');
      expect(res.status).toBe(422);

      const detail = await request(app).get(`/api/tickets/${created.body.id}`);
      expect(detail.body.status).toBe('Open');
    });

    test('Closed -> Open is rejected', async () => {
      const created = await createTicket({ title: 'Invalid Closed to Open' });
      await setStatus(created.body.id, 'In Progress');
      await setStatus(created.body.id, 'Resolved');
      await setStatus(created.body.id, 'Closed');

      const res = await setStatus(created.body.id, 'Open');
      expect(res.status).toBe(422);
    });

    test('Cancelled -> In Progress is rejected', async () => {
      const created = await createTicket({ title: 'Invalid Cancelled to IP' });
      await setStatus(created.body.id, 'Cancelled');

      const res = await setStatus(created.body.id, 'In Progress');
      expect(res.status).toBe(422);
    });
  });

  describe('search and filter', () => {
    test('keyword search matches title', async () => {
      await createTicket({ title: 'UniqueSearchKeywordXYZ', description: 'irrelevant' });
      const res = await request(app).get('/api/tickets').query({ q: 'uniquesearchkeyword' });
      expect(res.status).toBe(200);
      expect(res.body.some((t) => t.title.includes('UniqueSearchKeywordXYZ'))).toBe(true);
    });

    test('status filter returns only matching tickets', async () => {
      const res = await request(app).get('/api/tickets').query({ status: 'Open' });
      expect(res.status).toBe(200);
      expect(res.body.length).toBeGreaterThan(0);
      expect(res.body.every((t) => t.status === 'Open')).toBe(true);
    });

    test('combined q and status filter uses AND semantics', async () => {
      const created = await createTicket({
        title: 'CombinedFilterABC',
        description: 'combined filter test',
      });
      expect(created.body.status).toBe('Open');

      const res = await request(app)
        .get('/api/tickets')
        .query({ q: 'CombinedFilterABC', status: 'Open' });
      expect(res.status).toBe(200);
      expect(res.body.some((t) => t.id === created.body.id)).toBe(true);

      const noMatch = await request(app)
        .get('/api/tickets')
        .query({ q: 'CombinedFilterABC', status: 'Closed' });
      expect(noMatch.body.some((t) => t.id === created.body.id)).toBe(false);
    });
  });

  describe('comments', () => {
    test('can add comment on closed ticket', async () => {
      const created = await createTicket({ title: 'Comment on closed' });
      await setStatus(created.body.id, 'In Progress');
      await setStatus(created.body.id, 'Resolved');
      await setStatus(created.body.id, 'Closed');

      const res = await request(app)
        .post(`/api/tickets/${created.body.id}/comments`)
        .set('X-User-Id', BOB)
        .send({ message: 'Post-close note' });
      expect(res.status).toBe(201);
      expect(res.body.message).toBe('Post-close note');
    });
  });
});
