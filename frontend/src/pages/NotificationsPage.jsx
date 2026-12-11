import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Bell, CheckCheck } from 'lucide-react';
import { apiRequest } from '../services/api';
import { useSocket } from '../context/SocketContext';

export default function NotificationsPage() {
  const [items, setItems] = useState([]);
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [loading, setLoading] = useState(true);
  const { setUnreadCount, lastNotification } = useSocket();

  const loadNotifications = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiRequest('/notifications', {
        params: { unreadOnly: unreadOnly ? 'true' : undefined, limit: 50 },
      });
      setItems(data.items);
      setUnreadCount(data.unreadCount || 0);
    } finally {
      setLoading(false);
    }
  }, [unreadOnly, setUnreadCount]);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications, lastNotification]);

  const markRead = async (id) => {
    await apiRequest(`/notifications/${id}`, { method: 'PATCH', body: { isRead: true } });
    loadNotifications();
  };

  const markAllRead = async () => {
    await apiRequest('/notifications/read-all', { method: 'PATCH' });
    loadNotifications();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Notifications</h1>
          <p className="text-sm text-slate-600">
            Real-time high-intent alerts and task assignment updates.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <label className="inline-flex items-center gap-2 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={unreadOnly}
              onChange={(e) => setUnreadOnly(e.target.checked)}
              className="h-4 w-4 accent-blue-600"
            />
            Unread only
          </label>
          <button
            type="button"
            onClick={markAllRead}
            className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <CheckCheck className="h-4 w-4" aria-hidden="true" />
            <span>Mark all read</span>
          </button>
        </div>
      </div>

      <div className="space-y-3">
        {loading ? (
          <div className="py-10 text-center text-sm text-slate-500">Loading notifications...</div>
        ) : items.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
            <Bell className="mx-auto mb-2 h-8 w-8 text-slate-300" aria-hidden="true" />
            No notifications to display.
          </div>
        ) : (
          items.map((n) => (
            <div
              key={n._id}
              className={`flex flex-wrap items-center justify-between gap-4 rounded-2xl border p-4 shadow-xs ${
                n.isRead ? 'border-slate-200 bg-white' : 'border-blue-200 bg-blue-50/50'
              }`}
            >
              <div>
                <div className="flex items-center gap-2">
                  {!n.isRead ? (
                    <span className="h-2 w-2 rounded-full bg-blue-600" aria-label="Unread" />
                  ) : null}
                  <span className="text-sm font-semibold text-slate-900">{n.title}</span>
                  <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                    {n.type}
                  </span>
                </div>
                <p className="mt-1 text-sm text-slate-600">{n.message}</p>
                <div className="mt-2 flex items-center gap-4 text-xs text-slate-500">
                  <span>{new Date(n.createdAt).toLocaleString()}</span>
                  {n.relatedModel === 'Company' && n.relatedId ? (
                    <Link to={`/companies/${n.relatedId}`} className="font-medium text-blue-600 hover:underline">
                      Open Company →
                    </Link>
                  ) : null}
                </div>
              </div>

              {!n.isRead ? (
                <button
                  type="button"
                  onClick={() => markRead(n._id)}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Mark read
                </button>
              ) : null}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
