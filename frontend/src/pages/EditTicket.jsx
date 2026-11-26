import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ticketsApi } from '../api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import TicketForm from '../components/TicketForm';
import { SectionLoader } from '../components/Loader';
import useDocumentTitle from '../hooks/useDocumentTitle';

export default function EditTicket() {
  useDocumentTitle('Edit ticket');
  const { id } = useParams();
  const { isAdmin } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const [ticket, setTicket] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    ticketsApi
      .get(id)
      .then((res) => setTicket(res.data))
      .catch((err) => setError(err.message));
  }, [id]);

  if (error) return <div className="alert alert-error">{error}</div>;
  if (!ticket) return <SectionLoader />;

  if (!isAdmin && ticket.status !== 'open') {
    return (
      <div className="narrow card">
        <h2>This ticket can't be edited anymore</h2>
        <p className="muted">
          Our team has already started working on it. Add a comment instead if something has changed.
        </p>
        <Link to={`/tickets/${id}`} className="btn btn-primary">
          Back to ticket
        </Link>
      </div>
    );
  }

  const handleSubmit = async (values) => {
    // Only send what actually changed.
    const changed = Object.fromEntries(Object.entries(values).filter(([key, value]) => ticket[key] !== value));
    if (Object.keys(changed).length) {
      await ticketsApi.update(id, changed);
      toast.success('Ticket updated');
    }
    navigate(`/tickets/${id}`);
  };

  return (
    <div className="narrow stack-lg">
      <div className="page-header">
        <div>
          <span className="ticket-no">{ticket.ticketNumber}</span>
          <h1>Edit ticket</h1>
        </div>
      </div>
      <TicketForm
        initialValues={{
          title: ticket.title,
          description: ticket.description,
          category: ticket.category,
          priority: ticket.priority,
        }}
        submitLabel="Save changes"
        onSubmit={handleSubmit}
        onCancel={() => navigate(`/tickets/${id}`)}
      />
    </div>
  );
}
