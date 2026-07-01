import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api/client';
import PageNav from '../components/PageNav';
import TicketForm from '../components/TicketForm';

export default function TicketCreatePage() {
  const navigate = useNavigate();
  const [users, setUsers] = useState([]);
  const [error, setError] = useState('');
  const [errorDetails, setErrorDetails] = useState([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    api.getUsers().then(setUsers).catch(() => {
      setError('Failed to load users for assignee picker');
    });
  }, []);

  async function handleSubmit(data) {
    setError('');
    setErrorDetails([]);
    setIsSubmitting(true);
    try {
      const ticket = await api.createTicket(data);
      navigate(`/tickets/${ticket.id}`);
    } catch (err) {
      setError(err.message);
      setErrorDetails(err.details || []);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div>
      <PageNav />
      <h1>Create ticket</h1>
      <TicketForm
        users={users}
        onSubmit={handleSubmit}
        submitLabel="Create ticket"
        error={error}
        errorDetails={errorDetails}
        isSubmitting={isSubmitting}
      />
    </div>
  );
}
