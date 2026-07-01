import { useEffect, useState } from 'react';
import { api } from '../api/client';
import CommentSection from './CommentSection';
import ErrorMessage from './ErrorMessage';
import TicketDetailForm from './TicketDetailForm';

function statusClass(status) {
  return `status-badge status-${status.replace(/\s+/g, '-').toLowerCase()}`;
}

export default function TicketDetail({ ticketId }) {
  const [ticket, setTicket] = useState(null);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [saveError, setSaveError] = useState('');
  const [saveErrorDetails, setSaveErrorDetails] = useState([]);
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState('');

  const [transitionError, setTransitionError] = useState('');
  const [transitioning, setTransitioning] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setLoadError('');
      try {
        const [ticketData, usersData] = await Promise.all([
          api.getTicket(ticketId),
          api.getUsers(),
        ]);
        if (!cancelled) {
          setTicket(ticketData);
          setUsers(usersData);
        }
      } catch (err) {
        if (!cancelled) setLoadError(err.message || 'Failed to load ticket');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [ticketId]);

  async function handleSave(data) {
    setSaveError('');
    setSaveErrorDetails([]);
    setSaveSuccess('');
    setSaving(true);
    try {
      await api.updateTicket(ticketId, data);
      const refreshed = await api.getTicket(ticketId);
      setTicket(refreshed);
      setSaveSuccess('Changes saved.');
    } catch (err) {
      setSaveError(err.message || 'Failed to save changes');
      setSaveErrorDetails(err.details || []);
    } finally {
      setSaving(false);
    }
  }

  async function handleTransition(status) {
    setTransitionError('');
    setTransitioning(true);
    try {
      const updated = await api.transitionTicket(ticketId, status);
      setTicket((prev) => ({
        ...updated,
        comments: prev?.comments ?? updated.comments,
      }));
      setSaveSuccess(`Status changed to ${status}.`);
    } catch (err) {
      setTransitionError(err.message || 'Invalid status transition');
    } finally {
      setTransitioning(false);
    }
  }

  if (loading) return <p className="muted">Loading ticket...</p>;
  if (loadError) return <ErrorMessage message={loadError} />;
  if (!ticket) return null;

  return (
    <div className="ticket-detail">
      <div className="panel">
        <div className="detail-header">
          <h2>{ticket.title}</h2>
          <span className={statusClass(ticket.status)}>{ticket.status}</span>
        </div>

        <dl className="meta-grid">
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

        {saveSuccess && <p className="success-banner">{saveSuccess}</p>}
      </div>

      <div className="panel">
        <TicketDetailForm
          ticket={ticket}
          users={users}
          onSave={handleSave}
          error={saveError}
          errorDetails={saveErrorDetails}
          isSubmitting={saving}
        />
      </div>

      {ticket.allowedTransitions?.length > 0 ? (
        <div className="panel transitions">
          <h3>Change status</h3>
          <p className="muted section-hint">
            Only valid next statuses are shown for the current state.
          </p>
          <ErrorMessage message={transitionError} />
          <div className="transition-buttons">
            {ticket.allowedTransitions.map((nextStatus) => (
              <button
                key={nextStatus}
                type="button"
                disabled={transitioning || saving}
                onClick={() => handleTransition(nextStatus)}
              >
                → {nextStatus}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="panel transitions">
          <h3>Status</h3>
          <p className="muted">This ticket is in a terminal state and cannot be transitioned.</p>
        </div>
      )}

      <CommentSection ticketId={ticketId} comments={ticket.comments || []} />
    </div>
  );
}
