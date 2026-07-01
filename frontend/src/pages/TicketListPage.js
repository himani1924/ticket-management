import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import ErrorMessage from '../components/ErrorMessage';
import TicketList from '../components/TicketList';

export default function TicketListPage() {
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');

  const loadTickets = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await api.getTickets({
        q: q.trim() || undefined,
        status: status || undefined,
      });
      setTickets(data);
    } catch (err) {
      setError(err.message || 'Failed to load tickets');
    } finally {
      setLoading(false);
    }
  }, [q, status]);

  useEffect(() => {
    const timer = setTimeout(loadTickets, 300);
    return () => clearTimeout(timer);
  }, [loadTickets]);

  return (
    <div>
      <div className="page-header">
        <h1>Tickets</h1>
        <Link to="/tickets/new" className="button-link primary">
          New ticket
        </Link>
      </div>
      <ErrorMessage message={error} />
      <TicketList
        tickets={tickets}
        loading={loading}
        q={q}
        status={status}
        onQChange={setQ}
        onStatusChange={setStatus}
      />
    </div>
  );
}
