import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { dashboardApi } from '../api';
import { useAuth } from '../context/AuthContext';
import { SectionLoader } from '../components/Loader';
import { StatusBadge, PriorityBadge } from '../components/Badges';
import EmptyState from '../components/EmptyState';
import Icon from '../components/Icon';
import Avatar from '../components/Avatar';
import { CATEGORIES, PRIORITIES } from '../utils/constants';
import { timeAgo } from '../utils/format';
import useDocumentTitle from '../hooks/useDocumentTitle';

function StatCard({ label, value, tone, to }) {
  const content = (
    <>
      <span className="stat-label">{label}</span>
      <span className="stat-value">{value}</span>
    </>
  );
  return to ? (
    <Link to={to} className={`stat-card tone-${tone}`}>
      {content}
    </Link>
  ) : (
    <div className={`stat-card tone-${tone}`}>{content}</div>
  );
}

function BreakdownBars({ title, items, counts, total, kind }) {
  return (
    <section className="card">
      <h2 className="card-title">{title}</h2>
      <ul className="bars">
        {items.map(({ value, label }) => {
          const count = counts[value] || 0;
          const pct = total ? Math.round((count / total) * 100) : 0;
          return (
            <li key={value}>
              <div className="bar-row">
                <span>{label}</span>
                <span className="bar-count">
                  {count} <small>({pct}%)</small>
                </span>
              </div>
              <div className="bar-track">
                <div className={`bar-fill ${kind}-${value}`} style={{ width: `${pct}%` }} />
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export default function Dashboard() {
  useDocumentTitle('Dashboard');
  const { user, isAdmin } = useAuth();
  const [stats, setStats] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    dashboardApi
      .stats()
      .then((res) => setStats(res.data))
      .catch((err) => setError(err.message));
  }, []);

  const firstName = user.name.split(' ')[0];

  if (error) return <div className="alert alert-error">{error}</div>;
  if (!stats) return <SectionLoader label="Loading your dashboard…" />;

  const { byStatus } = stats;

  return (
    <div className="stack-lg">
      <div className="page-header">
        <div>
          <h1>Hi {firstName} 👋</h1>
          <p className="page-subtitle">
            {isAdmin ? "Here's what's happening across the helpdesk." : "Here's a quick look at your tickets."}
          </p>
        </div>
        <Link to="/tickets/new" className="btn btn-primary">
          <Icon name="plus" size={16} /> New ticket
        </Link>
      </div>

      <div className="stat-grid">
        <StatCard label="Total tickets" value={stats.total} tone="neutral" to="/tickets" />
        <StatCard label="Open" value={byStatus.open} tone="open" to="/tickets?status=open" />
        <StatCard label="In progress" value={byStatus.in_progress} tone="progress" to="/tickets?status=in_progress" />
        <StatCard label="Resolved" value={byStatus.resolved} tone="resolved" to="/tickets?status=resolved" />
        <StatCard label="Closed" value={byStatus.closed} tone="closed" to="/tickets?status=closed" />
      </div>

      {isAdmin && (
        <div className="stat-grid stat-grid-sm">
          <StatCard label="Unassigned & active" value={stats.unassigned} tone="warn" to="/tickets?assignedTo=unassigned" />
          <StatCard label="Assigned to me" value={stats.assignedToMe} tone="neutral" to="/tickets?assignedTo=me" />
          <StatCard
            label="Avg. resolution time"
            value={stats.avgResolutionHours == null ? '—' : `${stats.avgResolutionHours}h`}
            tone="neutral"
          />
          <StatCard label="Registered users" value={stats.totalUsers} tone="neutral" to="/users" />
        </div>
      )}

      <div className="dashboard-grid">
        <section className="card dashboard-recent">
          <div className="card-title-row">
            <h2 className="card-title">Recent tickets</h2>
            <Link to="/tickets" className="link">
              View all
            </Link>
          </div>
          {stats.recentTickets.length === 0 ? (
            <EmptyState
              title="No tickets yet"
              description="When a ticket is raised it will show up here."
              action={
                <Link to="/tickets/new" className="btn btn-primary btn-sm">
                  Raise a ticket
                </Link>
              }
            />
          ) : (
            <ul className="recent-list">
              {stats.recentTickets.map((t) => (
                <li key={t._id}>
                  <Link to={`/tickets/${t._id}`} className="recent-item">
                    <div className="recent-main">
                      <span className="ticket-no">{t.ticketNumber}</span>
                      <span className="recent-title">{t.title}</span>
                      <span className="muted small">
                        {isAdmin && t.createdBy ? `${t.createdBy.name} · ` : ''}
                        {timeAgo(t.createdAt)}
                      </span>
                    </div>
                    <div className="recent-badges">
                      <PriorityBadge priority={t.priority} />
                      <StatusBadge status={t.status} />
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <div className="stack">
          <BreakdownBars title="By priority" items={PRIORITIES} counts={stats.byPriority} total={stats.total} kind="priority" />
          <BreakdownBars title="By category" items={CATEGORIES} counts={stats.byCategory} total={stats.total} kind="category" />
        </div>
      </div>

      {isAdmin && stats.recentActivity?.length > 0 && (
        <section className="card">
          <h2 className="card-title">Latest activity</h2>
          <ul className="activity-feed">
            {stats.recentActivity.map((a) => (
              <li key={a._id}>
                <Avatar name={a.actor?.name} size={28} />
                <p>
                  <strong>{a.actor?.name}</strong> {a.message}
                  {a.ticket && a.ticketNumber && !a.message.includes(a.ticketNumber) && (
                    <>
                      {' '}
                      on <Link to={`/tickets/${a.ticket}`}>{a.ticketNumber}</Link>
                    </>
                  )}
                  <span className="muted small"> · {timeAgo(a.createdAt)}</span>
                </p>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
