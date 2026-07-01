import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import ErrorMessage from '../components/ErrorMessage';
import TicketList from '../components/TicketList';
import { useDebouncedValue } from '../hooks/useDebouncedValue';

const SEARCH_DEBOUNCE_MS = 300;

export default function TicketListPage() {
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [status, setStatus] = useState('');
  const debouncedQ = useDebouncedValue(searchInput.trim(), SEARCH_DEBOUNCE_MS);

  const loadTickets = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await api.getTickets({
        q: debouncedQ || undefined,
        status: status || undefined,
      });
      setTickets(data);
    } catch (err) {
      setError(err.message || 'Failed to load tickets');
    } finally {
      setLoading(false);
    }
  }, [debouncedQ, status]);

  useEffect(() => {
    loadTickets();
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
        searchInput={searchInput}
        status={status}
        onSearchChange={setSearchInput}
        onStatusChange={setStatus}
      />
    </div>
  );
}
