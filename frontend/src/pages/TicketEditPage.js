import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api } from '../api/client';
import ErrorMessage from '../components/ErrorMessage';
import PageNav from '../components/PageNav';
import TicketForm from '../components/TicketForm';

export default function TicketEditPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [users, setUsers] = useState([]);
  const [ticket, setTicket] = useState(null);
  const [error, setError] = useState('');
  const [errorDetails, setErrorDetails] = useState([]);
  const [loadError, setLoadError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    api.getUsers().then(setUsers).catch(console.error);
    api
      .getTicket(id)
      .then(setTicket)
      .catch((err) => setLoadError(err.message));
  }, [id]);

  async function handleSubmit(data) {
    setError('');
    setErrorDetails([]);
    setIsSubmitting(true);
    try {
      await api.updateTicket(id, data);
      navigate(`/tickets/${id}`);
    } catch (err) {
      setError(err.message);
      setErrorDetails(err.details || []);
    } finally {
      setIsSubmitting(false);
    }
  }

  if (loadError) return <ErrorMessage message={loadError} />;
  if (!ticket) return <p className="muted">Loading...</p>;

  return (
    <div>
      <PageNav to={`/tickets/${id}`} label="← Back to ticket" />
      <h1>Edit ticket</h1>
      <TicketForm
        initial={{
          title: ticket.title,
          description: ticket.description,
          priority: ticket.priority,
          assignedTo: ticket.assignedTo || '',
        }}
        users={users}
        onSubmit={handleSubmit}
        submitLabel="Save changes"
        error={error}
        errorDetails={errorDetails}
        isSubmitting={isSubmitting}
        cancelTo={`/tickets/${id}`}
      />
    </div>
  );
}
