const VALID_STATUSES = ['Open', 'In Progress', 'Resolved', 'Closed', 'Cancelled'];

const ALLOWED_TRANSITIONS = {
  Open: ['In Progress', 'Cancelled'],
  'In Progress': ['Resolved', 'Cancelled'],
  Resolved: ['Closed'],
  Closed: [],
  Cancelled: [],
};

function canTransition(fromStatus, toStatus) {
  if (fromStatus === toStatus) {
    return false;
  }
  const allowed = ALLOWED_TRANSITIONS[fromStatus] || [];
  return allowed.includes(toStatus);
}

function getAllowedTransitions(status) {
  return ALLOWED_TRANSITIONS[status] || [];
}

module.exports = {
  VALID_STATUSES,
  ALLOWED_TRANSITIONS,
  canTransition,
  getAllowedTransitions,
};
