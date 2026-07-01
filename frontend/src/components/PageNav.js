import { Link } from 'react-router-dom';

export default function PageNav({ to = '/', label = '← Back to tickets' }) {
  return (
    <nav className="page-nav">
      <Link to={to}>{label}</Link>
    </nav>
  );
}
