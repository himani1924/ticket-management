const { buildTicketListQuery, escapeIlikePattern, parseListTicketsQuery } = require('../src/queries/ticketListQuery');
const { ValidationError } = require('../src/errors');
const { VALID_STATUSES } = require('../src/stateMachine');

describe('ticketListQuery', () => {
  describe('buildTicketListQuery', () => {
    test('returns base query with no filters', () => {
      const { sql, params } = buildTicketListQuery({});
      expect(sql).toContain('FROM tickets t');
      expect(sql).not.toContain('WHERE');
      expect(sql).toContain('ORDER BY t.updated_at DESC');
      expect(params).toEqual([]);
    });

    test('adds ILIKE clause for keyword search', () => {
      const { sql, params } = buildTicketListQuery({ q: 'login' });
      expect(sql).toContain('t.title ILIKE $1 OR t.description ILIKE $1');
      expect(params).toEqual(['%login%']);
    });

    test('escapes ILIKE wildcards in keyword', () => {
      const { params } = buildTicketListQuery({ q: '100%' });
      expect(params).toEqual(['%100\\%%']);
    });

    test('adds status ANY clause for single status', () => {
      const { sql, params } = buildTicketListQuery({ status: 'Open' });
      expect(sql).toContain('t.status = ANY($1)');
      expect(params).toEqual([['Open']]);
    });

    test('supports comma-separated statuses', () => {
      const { sql, params } = buildTicketListQuery({ status: 'Open,In Progress' });
      expect(sql).toContain('t.status = ANY($1)');
      expect(params).toEqual([['Open', 'In Progress']]);
    });

    test('combines q and status with AND', () => {
      const { sql, params } = buildTicketListQuery({ q: 'bug', status: 'Open' });
      expect(sql).toContain('WHERE');
      expect(sql).toContain('ILIKE $1');
      expect(sql).toContain('t.status = ANY($2)');
      expect(params).toEqual(['%bug%', ['Open']]);
    });
  });

  describe('parseListTicketsQuery', () => {
    test('trims and accepts q', () => {
      expect(parseListTicketsQuery({ q: '  hello  ' })).toEqual({ q: 'hello' });
    });

    test('treats whitespace-only q as no filter', () => {
      expect(parseListTicketsQuery({ q: '   ' })).toEqual({});
    });

    test('passes through status', () => {
      expect(parseListTicketsQuery({ status: 'Closed' })).toEqual({ status: 'Closed' });
    });
  });

  describe('escapeIlikePattern', () => {
    test('escapes percent underscore and backslash', () => {
      expect(escapeIlikePattern('a%b_c\\d')).toBe('a\\%b\\_c\\\\d');
    });
  });
});

describe('ticketListQuery status validation', () => {
  test('throws for invalid status values', () => {
    expect(() => buildTicketListQuery({ status: 'NotAStatus' })).toThrow(ValidationError);
  });

  test('accepts all valid statuses', () => {
    for (const status of VALID_STATUSES) {
      expect(() => buildTicketListQuery({ status })).not.toThrow();
    }
  });
});
