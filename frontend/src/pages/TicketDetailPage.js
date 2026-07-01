import { useParams } from 'react-router-dom';
import PageNav from '../components/PageNav';
import TicketDetail from '../components/TicketDetail';

export default function TicketDetailPage() {
  const { id } = useParams();

  return (
    <div>
      <PageNav />
      <TicketDetail ticketId={id} />
    </div>
  );
}
