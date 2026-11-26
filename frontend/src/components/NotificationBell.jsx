import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { notificationsApi } from '../api';
import { timeAgo } from '../utils/format';
import Icon from './Icon';

const POLL_MS = 30000;

export default function NotificationBell() {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState([]);
  const [unread, setUnread] = useState(0);
  const wrapperRef = useRef(null);
  const navigate = useNavigate();
  const location = useLocation();

  const load = useCallback(async () => {
    try {
      const res = await notificationsApi.list({ limit: 6 });
      setItems(res.data);
      setUnread(res.meta.unreadCount);
    } catch {
      // Polling failures are not worth bothering the user with.
    }
  }, []);

  // Poll for new notifications, but only while the tab is visible.
  useEffect(() => {
    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') load();
    }, POLL_MS);
    return () => clearInterval(timer);
  }, [load]);

  // Initial load + refresh after navigating, since most actions create notifications.
  useEffect(() => {
    setOpen(false);
    load();
  }, [location.pathname, load]);

  useEffect(() => {
    if (!open) return undefined;
    const onClickOutside = (e) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, [open]);

  const openNotification = async (item) => {
    if (!item.isRead) {
      notificationsApi.markRead(item._id).catch(() => {});
      setUnread((n) => Math.max(n - 1, 0));
    }
    setOpen(false);
    if (item.ticket) navigate(`/tickets/${item.ticket._id}`);
  };

  const markAll = async () => {
    await notificationsApi.markAllRead();
    setItems((list) => list.map((n) => ({ ...n, isRead: true })));
    setUnread(0);
  };

  return (
    <div className="notif-wrapper" ref={wrapperRef}>
      <button
        type="button"
        className="icon-btn notif-trigger"
        onClick={() => setOpen((v) => !v)}
        aria-label={`Notifications${unread ? `, ${unread} unread` : ''}`}
        aria-expanded={open}
      >
        <Icon name="bell" />
        {unread > 0 && <span className="notif-count">{unread > 9 ? '9+' : unread}</span>}
      </button>

      {open && (
        <div className="notif-dropdown">
          <div className="notif-header">
            <strong>Notifications</strong>
            {unread > 0 && (
              <button type="button" className="link-btn" onClick={markAll}>
                Mark all read
              </button>
            )}
          </div>

          {items.length === 0 ? (
            <p className="notif-empty">You're all caught up.</p>
          ) : (
            <ul className="notif-list">
              {items.map((item) => (
                <li key={item._id}>
                  <button
                    type="button"
                    className={`notif-item ${item.isRead ? '' : 'unread'}`}
                    onClick={() => openNotification(item)}
                  >
                    <span className="notif-message">{item.message}</span>
                    <span className="notif-time">{timeAgo(item.createdAt)}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}

          <Link to="/notifications" className="notif-footer">
            View all notifications
          </Link>
        </div>
      )}
    </div>
  );
}
