import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ticketsApi, usersApi } from '../api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { StatusBadge, PriorityBadge, RoleBadge } from '../components/Badges';
import { SectionLoader, Spinner } from '../components/Loader';
import ConfirmDialog from '../components/ConfirmDialog';
import Avatar from '../components/Avatar';
import Icon from '../components/Icon';
import useDocumentTitle from '../hooks/useDocumentTitle';
import { PRIORITIES, STATUS_TRANSITIONS } from '../utils/constants';
import { formatDate, humanize, timeAgo } from '../utils/format';

function AdminPanel({ ticket, onUpdated }) {
  const toast = useToast();
  const [admins, setAdmins] = useState([]);
  const [busy, setBusy] = useState('');

  useEffect(() => {
    usersApi
      .list({ role: 'admin', limit: 50 })
      .then((res) => setAdmins(res.data.filter((u) => u.isActive)))
      .catch(() => setAdmins([]));
  }, []);

  const run = async (key, request, successMessage) => {
    setBusy(key);
    try {
      const res = await request();
      onUpdated(res.data);
      toast.success(successMessage);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy('');
    }
  };

  const nextStatuses = STATUS_TRANSITIONS[ticket.status] || [];

  return (
    <section className="card admin-panel">
      <h2 className="card-title">Manage ticket</h2>

      <div className="field">
        <label>Move to</label>
        <div className="status-actions">
          {nextStatuses.map((s) => (
            <button
              key={s}
              type="button"
              className={`btn btn-sm btn-status status-btn-${s}`}
              disabled={Boolean(busy)}
              onClick={() => run(`status-${s}`, () => ticketsApi.changeStatus(ticket._id, s), `Marked as ${humanize(s)}`)}
            >
              {busy === `status-${s}` && <Spinner size={12} />}
              {s === 'open' && ticket.status !== 'in_progress' ? 'Reopen' : humanize(s)}
            </button>
          ))}
        </div>
      </div>

      <div className="field">
        <label htmlFor="admin-priority">Priority</label>
        <select
          id="admin-priority"
          className="input"
          value={ticket.priority}
          disabled={Boolean(busy)}
          onChange={(e) =>
            run('priority', () => ticketsApi.changePriority(ticket._id, e.target.value), 'Priority updated')
          }
        >
          {PRIORITIES.map((p) => (
            <option key={p.value} value={p.value}>
              {p.label}
            </option>
          ))}
        </select>
      </div>

      <div className="field">
        <label htmlFor="admin-assignee">Assigned to</label>
        <select
          id="admin-assignee"
          className="input"
          value={ticket.assignedTo?._id || ''}
          disabled={Boolean(busy)}
          onChange={(e) =>
            run('assign', () => ticketsApi.assign(ticket._id, e.target.value || null), 'Assignee updated')
          }
        >
          <option value="">Unassigned</option>
          {admins.map((a) => (
            <option key={a._id} value={a._id}>
              {a.name}
            </option>
          ))}
        </select>
      </div>
    </section>
  );
}

function CommentThread({ ticket, comments, onAdded }) {
  const { user } = useAuth();
  const toast = useToast();
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const closed = ticket.status === 'closed';

  const submit = async (e) => {
    e.preventDefault();
    const text = message.trim();
    if (!text) return;
    setSending(true);
    try {
      const res = await ticketsApi.addComment(ticket._id, text);
      onAdded(res.data);
      setMessage('');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSending(false);
    }
  };

  return (
    <section className="card">
      <h2 className="card-title">
        Conversation <span className="muted">({comments.length})</span>
      </h2>

      {comments.length === 0 ? (
        <p className="muted">No replies yet. Start the conversation below.</p>
      ) : (
        <ul className="comments">
          {comments.map((c) => {
            const mine = c.author?._id === user._id;
            return (
              <li key={c._id} className={`comment ${c.author?.role === 'admin' ? 'from-support' : ''} ${mine ? 'mine' : ''}`}>
                <Avatar name={c.author?.name} size={32} />
                <div className="comment-body">
                  <div className="comment-meta">
                    <strong>{mine ? 'You' : c.author?.name || 'Deleted user'}</strong>
                    {c.author?.role === 'admin' && <RoleBadge role="admin" />}
                    <span className="muted small" title={formatDate(c.createdAt, true)}>
                      {timeAgo(c.createdAt)}
                    </span>
                  </div>
                  <p className="comment-text">{c.message}</p>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {closed ? (
        <p className="alert alert-info">This ticket is closed. It needs to be reopened before anyone can reply.</p>
      ) : (
        <form className="comment-form" onSubmit={submit}>
          <textarea
            className="input"
            rows={3}
            placeholder="Write a reply…"
            value={message}
            maxLength={2000}
            onChange={(e) => setMessage(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) submit(e);
            }}
            aria-label="Write a reply"
          />
          <div className="comment-form-actions">
            <span className="muted small hide-xs">Ctrl + Enter to send</span>
            <button type="submit" className="btn btn-primary btn-sm" disabled={sending || !message.trim()}>
              {sending ? <Spinner size={12} /> : <Icon name="send" size={14} />}
              Send
            </button>
          </div>
        </form>
      )}
    </section>
  );
}

function ActivityTimeline({ activity }) {
  return (
    <section className="card">
      <h2 className="card-title">Activity</h2>
      {activity.length === 0 ? (
        <p className="muted small">Nothing yet.</p>
      ) : (
        <ol className="timeline">
          {activity.map((a) => (
            <li key={a._id}>
              <span className="timeline-dot" aria-hidden="true" />
              <p>
                <strong>{a.actor?.name || 'Someone'}</strong> {a.message}
              </p>
              <span className="muted small" title={formatDate(a.createdAt, true)}>
                {timeAgo(a.createdAt)}
              </span>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

export default function TicketDetail() {
  const { id } = useParams();
  const { user, isAdmin } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [ticket, setTicket] = useState(null);
  const [comments, setComments] = useState([]);
  const [activity, setActivity] = useState([]);
  const [error, setError] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useDocumentTitle(ticket ? `${ticket.ticketNumber} · ${ticket.title}` : 'Ticket');

  const loadActivity = useCallback(() => {
    ticketsApi
      .activity(id)
      .then((res) => setActivity(res.data))
      .catch(() => {});
  }, [id]);

  useEffect(() => {
    setTicket(null);
    setError('');
    Promise.all([ticketsApi.get(id), ticketsApi.comments(id)])
      .then(([t, c]) => {
        setTicket(t.data);
        setComments(c.data);
      })
      .catch((err) => setError(err.message));
    loadActivity();
  }, [id, loadActivity]);

  // Activity entries are written by the event listeners right after the
  // request finishes, so give them a moment before re-fetching the timeline.
  const refreshActivitySoon = () => setTimeout(loadActivity, 600);

  const handleTicketUpdated = (updated) => {
    setTicket((prev) => ({ ...prev, ...updated }));
    refreshActivitySoon();
  };

  const handleCommentAdded = (comment) => {
    setComments((list) => [...list, comment]);
    refreshActivitySoon();
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await ticketsApi.remove(id);
      toast.success('Ticket deleted');
      navigate('/tickets', { replace: true });
    } catch (err) {
      toast.error(err.message);
      setDeleting(false);
      setConfirmDelete(false);
    }
  };

  if (error) {
    return (
      <div className="narrow stack">
        <div className="alert alert-error">{error}</div>
        <Link to="/tickets" className="btn btn-ghost">
          <Icon name="back" size={16} /> Back to tickets
        </Link>
      </div>
    );
  }
  if (!ticket) return <SectionLoader label="Loading ticket…" />;

  const isOwner = ticket.createdBy?._id === user._id;
  const canModify = isAdmin || (isOwner && ticket.status === 'open');

  return (
    <div className="stack-lg">
      <Link to="/tickets" className="back-link">
        <Icon name="back" size={16} /> Back to tickets
      </Link>

      <header className="ticket-header card">
        <div className="ticket-header-main">
          <span className="ticket-no">{ticket.ticketNumber}</span>
          <h1>{ticket.title}</h1>
          <div className="badge-row">
            <StatusBadge status={ticket.status} />
            <PriorityBadge priority={ticket.priority} />
            <span className="badge badge-outline">{humanize(ticket.category)}</span>
          </div>
        </div>

        {canModify && (
          <div className="ticket-header-actions">
            <Link to={`/tickets/${ticket._id}/edit`} className="btn btn-ghost btn-sm">
              <Icon name="edit" size={14} /> Edit
            </Link>
            <button type="button" className="btn btn-danger-ghost btn-sm" onClick={() => setConfirmDelete(true)}>
              <Icon name="trash" size={14} /> Delete
            </button>
          </div>
        )}
      </header>

      {isOwner && ticket.status === 'resolved' && (
        <div className="alert alert-success">
          Our team marked this ticket as resolved. If it's still not working, add a comment and we'll take another look.
        </div>
      )}

      <div className="detail-grid">
        <div className="stack-lg detail-main">
          <section className="card">
            <h2 className="card-title">Description</h2>
            <p className="description">{ticket.description}</p>
          </section>

          <CommentThread ticket={ticket} comments={comments} onAdded={handleCommentAdded} />
        </div>

        <aside className="stack-lg detail-side">
          {isAdmin && <AdminPanel ticket={ticket} onUpdated={handleTicketUpdated} />}

          <section className="card">
            <h2 className="card-title">Details</h2>
            <dl className="details-list">
              <div>
                <dt>Raised by</dt>
                <dd>
                  {ticket.createdBy?.name}
                  {isAdmin && <span className="muted small block">{ticket.createdBy?.email}</span>}
                </dd>
              </div>
              <div>
                <dt>Assigned to</dt>
                <dd>{ticket.assignedTo?.name || <span className="muted">Not assigned yet</span>}</dd>
              </div>
              <div>
                <dt>Created</dt>
                <dd>{formatDate(ticket.createdAt, true)}</dd>
              </div>
              <div>
                <dt>Last update</dt>
                <dd>{timeAgo(ticket.lastActivityAt || ticket.updatedAt)}</dd>
              </div>
              {ticket.resolvedAt && (
                <div>
                  <dt>Resolved</dt>
                  <dd>{formatDate(ticket.resolvedAt, true)}</dd>
                </div>
              )}
            </dl>
          </section>

          <ActivityTimeline activity={activity} />
        </aside>
      </div>

      <ConfirmDialog
        open={confirmDelete}
        title="Delete this ticket?"
        message={`${ticket.ticketNumber} and all of its comments will be removed permanently. This can't be undone.`}
        confirmLabel="Delete ticket"
        danger
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setConfirmDelete(false)}
      />
    </div>
  );
}
