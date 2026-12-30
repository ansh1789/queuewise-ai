import { Bell, CheckCheck } from 'lucide-react';
import DashboardLayout from '../../components/common/DashboardLayout';
import EmptyState from '../../components/common/EmptyState';
import { useNotifications } from '../../context/NotificationContext';
import { formatRelativeTime } from '../../utils/formatters';

const NotificationsPage = () => {
  const { notifications, unreadCount, markAsRead, markAllAsRead } = useNotifications();

  return (
    <DashboardLayout
      title="Notification Centre"
      subtitle={`${unreadCount} unread notification${unreadCount === 1 ? '' : 's'}`}
      actions={
        unreadCount > 0 && (
          <button type="button" onClick={markAllAsRead} className="btn-secondary py-2 text-xs">
            <CheckCheck className="h-4 w-4" />
            Mark all read
          </button>
        )
      }
    >
      {notifications.length === 0 ? (
        <EmptyState
          icon={Bell}
          title="You're all caught up"
          description="Appointment confirmations, turn-approaching alerts, and token calls will appear here in real time."
        />
      ) : (
        <div className="space-y-3 max-w-3xl">
          {notifications.map((notif) => (
            <div
              key={notif._id}
              onClick={() => {
                if (!notif.isRead) markAsRead(notif._id);
              }}
              className={`card p-5 transition cursor-pointer ${
                notif.isRead
                  ? 'bg-white hover:bg-slate-50/70'
                  : 'border-indigo-200 bg-indigo-50/40 hover:bg-indigo-50/70'
              }`}
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-start gap-3">
                  <span
                    className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${
                      notif.isRead ? 'bg-slate-300' : 'bg-indigo-600'
                    }`}
                  />
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">{notif.title}</h3>
                    <p className="mt-1 text-sm text-slate-600">{notif.message}</p>
                    <p className="mt-2 text-xs font-medium text-slate-400">
                      {notif.type?.replace(/_/g, ' ')} • {formatRelativeTime(notif.createdAt)}
                    </p>
                  </div>
                </div>
                {!notif.isRead && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      markAsRead(notif._id);
                    }}
                    className="shrink-0 text-xs font-semibold text-indigo-600 hover:text-indigo-700"
                  >
                    Mark read
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </DashboardLayout>
  );
};

export default NotificationsPage;
