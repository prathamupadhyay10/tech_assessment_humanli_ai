import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { notificationsApi } from '../api';
import { useToast } from '../context/ToastContext';
import { SectionLoader } from '../components/Loader';
import EmptyState from '../components/EmptyState';
import Pagination from '../components/Pagination';
import useDocumentTitle from '../hooks/useDocumentTitle';
import { formatDate, timeAgo } from '../utils/format';

export default function Notifications() {
  useDocumentTitle('Notifications');
  const navigate = useNavigate();
  const toast = useToast();
  const [items, setItems] = useState([]);
  const [meta, setMeta] = useState(null);
  const [page, setPage] = useState(1);
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    notificationsApi
      .list({ page, limit: 15, ...(unreadOnly && { unread: 'true' }) })
      .then((res) => {
        setItems(res.data);
        setMeta(res.meta);
      })
      .catch((err) => toast.error(err.message))
      .finally(() => setLoading(false));
  }, [page, unreadOnly, toast]);

  const open = (item) => {
    if (!item.isRead) notificationsApi.markRead(item._id).catch(() => {});
    if (item.ticket) navigate(`/tickets/${item.ticket._id}`);
  };

  const markAll = async () => {
    try {
      await notificationsApi.markAllRead();
      setItems((list) => list.map((n) => ({ ...n, isRead: true })));
      setMeta((m) => ({ ...m, unreadCount: 0 }));
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div className="narrow stack-lg">
      <div className="page-header">
        <div>
          <h1>Notifications</h1>
          <p className="page-subtitle">{meta ? `${meta.unreadCount} unread` : ' '}</p>
        </div>
        <div className="header-actions">
          <div className="segmented" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={!unreadOnly}
              className={!unreadOnly ? 'active' : ''}
              onClick={() => {
                setUnreadOnly(false);
                setPage(1);
              }}
            >
              All
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={unreadOnly}
              className={unreadOnly ? 'active' : ''}
              onClick={() => {
                setUnreadOnly(true);
                setPage(1);
              }}
            >
              Unread
            </button>
          </div>
          {meta?.unreadCount > 0 && (
            <button type="button" className="btn btn-ghost btn-sm" onClick={markAll}>
              Mark all read
            </button>
          )}
        </div>
      </div>

      {loading ? (
        <SectionLoader />
      ) : items.length === 0 ? (
        <EmptyState
          icon="bell"
          title={unreadOnly ? 'No unread notifications' : 'No notifications yet'}
          description="Updates about your tickets will show up here."
        />
      ) : (
        <ul className="card notif-page-list">
          {items.map((item) => (
            <li key={item._id}>
              <button type="button" className={`notif-item ${item.isRead ? '' : 'unread'}`} onClick={() => open(item)}>
                <span className="notif-message">{item.message}</span>
                <span className="notif-time" title={formatDate(item.createdAt, true)}>
                  {timeAgo(item.createdAt)}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}

      <Pagination meta={meta} onChange={setPage} />
    </div>
  );
}
