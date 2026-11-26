import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ticketsApi } from '../api';
import { useAuth } from '../context/AuthContext';
import { StatusBadge, PriorityBadge } from '../components/Badges';
import { SectionLoader } from '../components/Loader';
import EmptyState from '../components/EmptyState';
import Pagination from '../components/Pagination';
import Icon from '../components/Icon';
import useDebounce from '../hooks/useDebounce';
import useDocumentTitle from '../hooks/useDocumentTitle';
import { CATEGORIES, PRIORITIES, SORT_OPTIONS, STATUSES } from '../utils/constants';
import { formatDate, humanize, timeAgo } from '../utils/format';

const FILTER_KEYS = ['status', 'priority', 'category', 'assignedTo', 'createdBy'];

export default function Tickets() {
  const { isAdmin } = useAuth();
  useDocumentTitle(isAdmin ? 'All tickets' : 'My tickets');

  // Filters live in the URL so they survive a refresh and can be shared / linked from the dashboard.
  const [params, setParams] = useSearchParams();
  const [search, setSearch] = useState(params.get('search') || '');
  const debouncedSearch = useDebounce(search.trim());

  const [tickets, setTickets] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showFilters, setShowFilters] = useState(false);

  const sort = `${params.get('sortBy') || 'createdAt'}:${params.get('order') || 'desc'}`;
  const page = Number(params.get('page')) || 1;

  const updateParams = (changes, resetPage = true) => {
    const next = new URLSearchParams(params);
    Object.entries(changes).forEach(([key, value]) => {
      if (value) next.set(key, value);
      else next.delete(key);
    });
    if (resetPage) next.delete('page');
    setParams(next, { replace: true });
  };

  // Push the debounced search term into the URL.
  useEffect(() => {
    if ((params.get('search') || '') !== debouncedSearch) updateParams({ search: debouncedSearch });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch]);

  const query = params.toString();

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');

    ticketsApi
      .list(Object.fromEntries(new URLSearchParams(query)))
      .then((res) => {
        if (cancelled) return;
        setTickets(res.data);
        setMeta(res.meta);
      })
      .catch((err) => !cancelled && setError(err.message))
      .finally(() => !cancelled && setLoading(false));

    return () => {
      cancelled = true;
    };
  }, [query]);

  const activeFilters = FILTER_KEYS.filter((key) => params.get(key));
  const hasFilters = activeFilters.length > 0 || Boolean(params.get('search'));

  const clearFilters = () => {
    setSearch('');
    setParams(new URLSearchParams(), { replace: true });
  };

  const onSortChange = (e) => {
    const [sortBy, order] = e.target.value.split(':');
    updateParams({ sortBy, order });
  };

  const filterLabel = (key, value) => {
    if (key === 'assignedTo') return value === 'me' ? 'Assigned to me' : value === 'unassigned' ? 'Unassigned' : 'Assignee';
    if (key === 'createdBy') return 'Specific user';
    return humanize(value);
  };

  return (
    <div className="stack-lg">
      <div className="page-header">
        <div>
          <h1>{isAdmin ? 'All tickets' : 'My tickets'}</h1>
          <p className="page-subtitle">
            {isAdmin ? 'Every ticket raised by every user.' : 'Everything you have raised with support.'}
          </p>
        </div>
        <Link to="/tickets/new" className="btn btn-primary">
          <Icon name="plus" size={16} /> New ticket
        </Link>
      </div>

      <section className="card toolbar">
        <div className="toolbar-top">
          <label className="search-box">
            <Icon name="search" size={16} />
            <input
              type="search"
              placeholder="Search by title, description or ticket number"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Search tickets"
            />
          </label>
          <button
            type="button"
            className={`btn btn-ghost filters-toggle ${showFilters ? 'active' : ''}`}
            onClick={() => setShowFilters((v) => !v)}
            aria-expanded={showFilters}
          >
            <Icon name="filter" size={16} /> Filters
            {activeFilters.length > 0 && <span className="pill-count">{activeFilters.length}</span>}
          </button>
        </div>

        <div className={`toolbar-filters ${showFilters ? 'open' : ''}`}>
          <select
            className="input"
            value={params.get('status') || ''}
            onChange={(e) => updateParams({ status: e.target.value })}
            aria-label="Filter by status"
          >
            <option value="">All statuses</option>
            {STATUSES.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>

          <select
            className="input"
            value={params.get('priority') || ''}
            onChange={(e) => updateParams({ priority: e.target.value })}
            aria-label="Filter by priority"
          >
            <option value="">All priorities</option>
            {PRIORITIES.map((p) => (
              <option key={p.value} value={p.value}>
                {p.label}
              </option>
            ))}
          </select>

          <select
            className="input"
            value={params.get('category') || ''}
            onChange={(e) => updateParams({ category: e.target.value })}
            aria-label="Filter by category"
          >
            <option value="">All categories</option>
            {CATEGORIES.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>

          {isAdmin && (
            <select
              className="input"
              value={['me', 'unassigned'].includes(params.get('assignedTo')) ? params.get('assignedTo') : ''}
              onChange={(e) => updateParams({ assignedTo: e.target.value })}
              aria-label="Filter by assignee"
            >
              <option value="">Anyone</option>
              <option value="me">Assigned to me</option>
              <option value="unassigned">Unassigned</option>
            </select>
          )}

          <select className="input" value={sort} onChange={onSortChange} aria-label="Sort tickets">
            {SORT_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </div>

        {hasFilters && (
          <div className="active-filters">
            {activeFilters.map((key) => (
              <button key={key} type="button" className="chip" onClick={() => updateParams({ [key]: '' })}>
                {filterLabel(key, params.get(key))} <Icon name="close" size={12} />
              </button>
            ))}
            <button type="button" className="link-btn" onClick={clearFilters}>
              Clear all
            </button>
          </div>
        )}
      </section>

      {error && <div className="alert alert-error">{error}</div>}

      {loading && !tickets.length ? (
        <SectionLoader label="Loading tickets…" />
      ) : tickets.length === 0 && !error ? (
        <EmptyState
          icon="ticket"
          title={hasFilters ? 'No tickets match these filters' : 'No tickets yet'}
          description={hasFilters ? 'Try removing a filter or searching for something else.' : 'Raise your first ticket and our team will get on it.'}
          action={
            hasFilters ? (
              <button type="button" className="btn btn-ghost btn-sm" onClick={clearFilters}>
                Clear filters
              </button>
            ) : (
              <Link to="/tickets/new" className="btn btn-primary btn-sm">
                Raise a ticket
              </Link>
            )
          }
        />
      ) : (
        <section className={`card ticket-table ${loading ? 'is-refreshing' : ''}`}>
          <div className={`ticket-row ticket-head ${isAdmin ? 'with-owner' : ''}`} aria-hidden="true">
            <span>Ticket</span>
            {isAdmin && <span>Raised by</span>}
            <span>Category</span>
            <span>Priority</span>
            <span>Status</span>
            <span>Updated</span>
          </div>

          {tickets.map((t) => (
            <Link key={t._id} to={`/tickets/${t._id}`} className={`ticket-row ${isAdmin ? 'with-owner' : ''}`}>
              <div className="ticket-cell-main">
                <span className="ticket-no">{t.ticketNumber}</span>
                <span className="ticket-title">{t.title}</span>
                <span className="ticket-sub muted small">
                  Opened {formatDate(t.createdAt)}
                  {t.commentCount > 0 && (
                    <>
                      {' · '}
                      <Icon name="message" size={12} /> {t.commentCount}
                    </>
                  )}
                </span>
              </div>
              {isAdmin && (
                <span className="ticket-cell" data-label="Raised by">
                  {t.createdBy?.name || 'Deleted user'}
                </span>
              )}
              <span className="ticket-cell" data-label="Category">
                {humanize(t.category)}
              </span>
              <span className="ticket-cell" data-label="Priority">
                <PriorityBadge priority={t.priority} />
              </span>
              <span className="ticket-cell" data-label="Status">
                <StatusBadge status={t.status} />
              </span>
              <span className="ticket-cell muted" data-label="Updated">
                {timeAgo(t.lastActivityAt || t.updatedAt)}
              </span>
            </Link>
          ))}
        </section>
      )}

      <Pagination meta={meta} onChange={(p) => updateParams({ page: String(p) }, false)} />
    </div>
  );
}
