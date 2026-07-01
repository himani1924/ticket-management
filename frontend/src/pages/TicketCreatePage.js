import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api/client';
import TicketForm from '../components/TicketForm';

export default function TicketCreatePage() {
  const navigate = useNavigate();
  const [users, setUsers] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    api.getUsers().then(setUsers).catch(console.error);
  }, []);

  async function handleSubmit(data) {
    setError('');
    try {
      const ticket = await api.createTicket(data);
      navigate(`/tickets/${ticket.id}`);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div>
      <h1>Create ticket</h1>
      <TicketForm users={users} onSubmit={handleSubmit} submitLabel="Create ticket" error={error} />
    </div>
  );
}
