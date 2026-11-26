import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { usersApi } from '../api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { RoleBadge } from '../components/Badges';
import { SectionLoader } from '../components/Loader';
import Avatar from '../components/Avatar';
import Icon from '../components/Icon';
import Pagination from '../components/Pagination';
import EmptyState from '../components/EmptyState';
import useDebounce from '../hooks/useDebounce';
import useDocumentTitle from '../hooks/useDocumentTitle';
import { formatDate } from '../utils/format';

export default function Users() {
  useDocumentTitle('Users');
  const { user: me } = useAuth();
  const toast = useToast();
  const [users, setUsers] = useState([]);
  const [meta, setMeta] = useState(null);
  const [page, setPage] = useState(1);
  const [role, setRole] = useState('');
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search.trim());
  const [loading, setLoading] = useState(true);

  useEffect(() => setPage(1), [role, debouncedSearch]);

  useEffect(() => {
    setLoading(true);
    usersApi
      .list({ page, limit: 12, ...(role && { role }), ...(debouncedSearch && { search: debouncedSearch }) })
      .then((res) => {
        setUsers(res.data);
        setMeta(res.meta);
      })
      .catch((err) => toast.error(err.message))
      .finally(() => setLoading(false));
  }, [page, role, debouncedSearch, toast]);

  const toggleActive = async (u) => {
    try {
      const res = await usersApi.setStatus(u._id, !u.isActive);
      setUsers((list) => list.map((x) => (x._id === u._id ? { ...x, isActive: res.data.isActive } : x)));
      toast.success(res.message);
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div className="stack-lg">
      <div className="page-header">
        <div>
          <h1>Users</h1>
          <p className="page-subtitle">Everyone who has an account, and the tickets they have raised.</p>
        </div>
      </div>

      <section className="card toolbar">
        <div className="toolbar-top">
          <label className="search-box">
            <Icon name="search" size={16} />
            <input
              type="search"
              placeholder="Search by name or email"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Search users"
            />
          </label>
          <select className="input input-auto" value={role} onChange={(e) => setRole(e.target.value)} aria-label="Filter by role">
            <option value="">All roles</option>
            <option value="user">Users</option>
            <option value="admin">Admins</option>
          </select>
        </div>
      </section>

      {loading ? (
        <SectionLoader />
      ) : users.length === 0 ? (
        <EmptyState icon="users" title="No users found" />
      ) : (
        <div className="user-grid">
          {users.map((u) => (
            <article key={u._id} className={`card user-card ${u.isActive ? '' : 'inactive'}`}>
              <div className="user-card-head">
                <Avatar name={u.name} size={40} />
                <div className="user-card-info">
                  <strong>{u.name}</strong>
                  <span className="muted small">{u.email}</span>
                </div>
                <RoleBadge role={u.role} />
              </div>

              <dl className="user-stats">
                <div>
                  <dt>Tickets</dt>
                  <dd>{u.ticketCount}</dd>
                </div>
                <div>
                  <dt>Active</dt>
                  <dd>{u.openTicketCount}</dd>
                </div>
                <div>
                  <dt>Joined</dt>
                  <dd>{formatDate(u.createdAt)}</dd>
                </div>
              </dl>

              <div className="user-card-actions">
                {u.ticketCount > 0 && (
                  <Link to={`/tickets?createdBy=${u._id}`} className="btn btn-ghost btn-sm">
                    View tickets
                  </Link>
                )}
                {u._id !== me._id && (
                  <button
                    type="button"
                    className={`btn btn-sm ${u.isActive ? 'btn-danger-ghost' : 'btn-ghost'}`}
                    onClick={() => toggleActive(u)}
                  >
                    {u.isActive ? 'Deactivate' : 'Activate'}
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}

      <Pagination meta={meta} onChange={setPage} />
    </div>
  );
}
