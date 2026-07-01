import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api } from '../api/client';
import TicketForm from '../components/TicketForm';

export default function TicketEditPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [users, setUsers] = useState([]);
  const [ticket, setTicket] = useState(null);
  const [error, setError] = useState('');
  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    api.getUsers().then(setUsers).catch(console.error);
    api
      .getTicket(id)
      .then(setTicket)
      .catch((err) => setLoadError(err.message));
  }, [id]);

  async function handleSubmit(data) {
    setError('');
    try {
      await api.updateTicket(id, data);
      navigate(`/tickets/${id}`);
    } catch (err) {
      setError(err.message);
    }
  }

  if (loadError) return <div className="error-banner">{loadError}</div>;
  if (!ticket) return <p>Loading...</p>;

  return (
    <div>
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
      />
    </div>
  );
}
