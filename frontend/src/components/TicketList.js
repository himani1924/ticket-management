import { Link } from 'react-router-dom';
import { STATUSES } from '../constants';

function statusClass(status) {
  return `status-badge status-${status.replace(/\s+/g, '-').toLowerCase()}`;
}

export default function TicketList({
  tickets,
  loading,
  searchInput,
  status,
  onSearchChange,
  onStatusChange,
}) {
  return (
    <div className="panel">
      <div className="filters">
        <label className="filter-field">
          <span className="filter-label">Search</span>
          <input
            type="search"
            placeholder="Search title or description..."
            value={searchInput}
            onChange={(e) => onSearchChange(e.target.value)}
          />
        </label>
        <label className="filter-field filter-field-status">
          <span className="filter-label">Status</span>
          <select value={status} onChange={(e) => onStatusChange(e.target.value)}>
            <option value="">All statuses</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </label>
      </div>

      {loading ? (
        <p>Loading tickets...</p>
      ) : tickets.length === 0 ? (
        <p className="muted">No tickets found.</p>
      ) : (
        <table className="ticket-table">
          <thead>
            <tr>
              <th>Title</th>
              <th>Priority</th>
              <th>Status</th>
              <th>Assignee</th>
              <th>Updated</th>
            </tr>
          </thead>
          <tbody>
            {tickets.map((ticket) => (
              <tr key={ticket.id}>
                <td>
                  <Link to={`/tickets/${ticket.id}`}>{ticket.title}</Link>
                </td>
                <td>{ticket.priority}</td>
                <td>
                  <span className={statusClass(ticket.status)}>{ticket.status}</span>
                </td>
                <td>{ticket.assignedToUser?.name || '—'}</td>
                <td>{new Date(ticket.updatedAt).toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
