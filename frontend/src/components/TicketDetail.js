import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import CommentSection from './CommentSection';

function statusClass(status) {
  return `status-badge status-${status.replace(/\s+/g, '-').toLowerCase()}`;
}

export default function TicketDetail({ ticketId, onUpdated }) {
  const [ticket, setTicket] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [transitionError, setTransitionError] = useState('');

  async function loadTicket() {
    setLoading(true);
    setError('');
    try {
      const data = await api.getTicket(ticketId);
      setTicket(data);
      onUpdated?.(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadTicket();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ticketId]);

  async function handleTransition(status) {
    setTransitionError('');
    try {
      const updated = await api.updateTicket(ticketId, { status });
      setTicket(updated);
      onUpdated?.(updated);
    } catch (err) {
      setTransitionError(err.message);
    }
  }

  if (loading) return <p>Loading ticket...</p>;
  if (error) return <div className="error-banner">{error}</div>;
  if (!ticket) return null;

  return (
    <div className="ticket-detail">
      <div className="panel">
        <div className="detail-header">
          <h2>{ticket.title}</h2>
          <span className={statusClass(ticket.status)}>{ticket.status}</span>
        </div>

        <p className="ticket-description">{ticket.description}</p>

        <dl className="meta-grid">
          <div>
            <dt>Priority</dt>
            <dd>{ticket.priority}</dd>
          </div>
          <div>
            <dt>Assignee</dt>
            <dd>{ticket.assignedToUser?.name || 'Unassigned'}</dd>
          </div>
          <div>
            <dt>Created by</dt>
            <dd>{ticket.createdByUser?.name}</dd>
          </div>
          <div>
            <dt>Updated</dt>
            <dd>{new Date(ticket.updatedAt).toLocaleString()}</dd>
          </div>
        </dl>

        <div className="actions">
          <Link to={`/tickets/${ticketId}/edit`} className="button-link">
            Edit ticket
          </Link>
        </div>

        {ticket.allowedTransitions?.length > 0 && (
          <div className="transitions">
            <h3>Change status</h3>
            {transitionError && <div className="error-banner">{transitionError}</div>}
            <div className="transition-buttons">
              {ticket.allowedTransitions.map((status) => (
                <button key={status} type="button" onClick={() => handleTransition(status)}>
                  → {status}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      <CommentSection ticketId={ticketId} comments={ticket.comments || []} />
    </div>
  );
}
