const { canTransition, ALLOWED_TRANSITIONS } = require('../src/stateMachine');

describe('stateMachine', () => {
  const validPairs = [
    ['Open', 'In Progress'],
    ['Open', 'Cancelled'],
    ['In Progress', 'Resolved'],
    ['In Progress', 'Cancelled'],
    ['Resolved', 'Closed'],
  ];

  test.each(validPairs)('allows %s -> %s', (from, to) => {
    expect(canTransition(from, to)).toBe(true);
  });

  const invalidPairs = [
    ['Open', 'Closed'],
    ['Open', 'Resolved'],
    ['In Progress', 'Open'],
    ['Resolved', 'Open'],
    ['Closed', 'Open'],
    ['Cancelled', 'In Progress'],
    ['Closed', 'Cancelled'],
  ];

  test.each(invalidPairs)('rejects %s -> %s', (from, to) => {
    expect(canTransition(from, to)).toBe(false);
  });

  test('same status is allowed (no-op)', () => {
    expect(canTransition('Open', 'Open')).toBe(true);
  });

  test('terminal states have no outgoing transitions', () => {
    expect(ALLOWED_TRANSITIONS.Closed).toEqual([]);
    expect(ALLOWED_TRANSITIONS.Cancelled).toEqual([]);
  });
});
