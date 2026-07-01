import { Link, useParams } from 'react-router-dom';
import TicketDetail from '../components/TicketDetail';

export default function TicketDetailPage() {
  const { id } = useParams();

  return (
    <div>
      <p>
        <Link to="/">← Back to tickets</Link>
      </p>
      <TicketDetail ticketId={id} />
    </div>
  );
}
