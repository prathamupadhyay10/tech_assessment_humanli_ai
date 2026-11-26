import { useNavigate } from 'react-router-dom';
import { ticketsApi } from '../api';
import { useToast } from '../context/ToastContext';
import TicketForm from '../components/TicketForm';
import useDocumentTitle from '../hooks/useDocumentTitle';

export default function CreateTicket() {
  useDocumentTitle('New ticket');
  const navigate = useNavigate();
  const toast = useToast();

  const handleSubmit = async (values) => {
    const res = await ticketsApi.create(values);
    toast.success(`Ticket ${res.data.ticketNumber} created`);
    navigate(`/tickets/${res.data._id}`, { replace: true });
  };

  return (
    <div className="narrow stack-lg">
      <div className="page-header">
        <div>
          <h1>Raise a new ticket</h1>
          <p className="page-subtitle">The more detail you share, the faster we can sort it out.</p>
        </div>
      </div>
      <TicketForm submitLabel="Submit ticket" onSubmit={handleSubmit} onCancel={() => navigate(-1)} />
    </div>
  );
}
