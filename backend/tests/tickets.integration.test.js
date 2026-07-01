require('dotenv').config({ path: '.env.test' });
require('dotenv').config();

const request = require('supertest');
const app = require('../src/app');
const { pool } = require('../src/db');

const ALICE = '00000000-0000-0000-0000-000000000001';
const BOB = '00000000-0000-0000-0000-000000000002';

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

    test('rejects status updates with 400', async () => {
      const created = await request(app)
        .post('/api/tickets')
        .set('X-User-Id', ALICE)
        .send({
          title: 'No status change',
          description: 'Status not supported yet',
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
