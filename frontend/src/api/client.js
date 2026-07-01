import { API_BASE_URL, CURRENT_USER_KEY, DEFAULT_USER_ID } from '../constants';

function getCurrentUserId() {
  return localStorage.getItem(CURRENT_USER_KEY) || DEFAULT_USER_ID;
}

async function request(path, options = {}) {
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };

  if (options.method && options.method !== 'GET') {
    headers['X-User-Id'] = getCurrentUserId();
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const error = new Error(data.error || 'Request failed');
    error.status = response.status;
    error.details = data.details || [];
    throw error;
  }

  return data;
}

export const api = {
  getUsers: () => request('/users'),
  getTickets: (params = {}) => {
    const query = new URLSearchParams();
    if (params.q) query.set('q', params.q);
    if (params.status) query.set('status', params.status);
    const qs = query.toString();
    return request(`/tickets${qs ? `?${qs}` : ''}`);
  },
  getTicket: (id) => request(`/tickets/${id}`),
  createTicket: (body) =>
    request('/tickets', { method: 'POST', body: JSON.stringify(body) }),
  updateTicket: (id, body) =>
    request(`/tickets/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
  transitionTicket: (id, status) =>
    request(`/tickets/${id}/transitions`, {
      method: 'POST',
      body: JSON.stringify({ status }),
    }),
  getComments: (ticketId) => request(`/tickets/${ticketId}/comments`),
  addComment: (ticketId, message) =>
    request(`/tickets/${ticketId}/comments`, {
      method: 'POST',
      body: JSON.stringify({ message }),
    }),
};
