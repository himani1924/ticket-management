import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import CommentSection from './CommentSection';
import ErrorMessage from './ErrorMessage';

function statusClass(status) {
  return `status-badge status-${status.replace(/\s+/g, '-').toLowerCase()}`;
}

export default function TicketDetail({ ticketId }) {
  const [ticket, setTicket] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [transitionError, setTransitionError] = useState('');
  const [transitioning, setTransitioning] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError('');
      try {
        const data = await api.getTicket(ticketId);
        if (!cancelled) setTicket(data);
      } catch (err) {
        if (!cancelled) setError(err.message || 'Failed to load ticket');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [ticketId]);

  async function handleTransition(status) {
    setTransitionError('');
    setTransitioning(true);
    try {
      const updated = await api.transitionTicket(ticketId, status);
      setTicket(updated);
    } catch (err) {
      setTransitionError(err.message);
    } finally {
      setTransitioning(false);
    }
  }

  if (loading) return <p className="muted">Loading ticket...</p>;
  if (error) return <ErrorMessage message={error} />;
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
            <dt>Created</dt>
            <dd>{new Date(ticket.createdAt).toLocaleString()}</dd>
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
            <ErrorMessage message={transitionError} />
            <div className="transition-buttons">
              {ticket.allowedTransitions.map((nextStatus) => (
                <button
                  key={nextStatus}
                  type="button"
                  disabled={transitioning}
                  onClick={() => handleTransition(nextStatus)}
                >
                  → {nextStatus}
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
