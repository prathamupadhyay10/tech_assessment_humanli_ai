import { Link } from 'react-router-dom';
import EmptyState from '../components/EmptyState';
import useDocumentTitle from '../hooks/useDocumentTitle';

export default function NotFound() {
  useDocumentTitle('Page not found');
  return (
    <EmptyState
      icon="search"
      title="We couldn't find that page"
      description="The link may be broken or the page may have been removed."
      action={
        <Link to="/dashboard" className="btn btn-primary btn-sm">
          Go to dashboard
        </Link>
      }
    />
  );
}
