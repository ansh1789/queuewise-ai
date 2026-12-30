import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  CalendarPlus,
  Ticket,
  Clock,
  Users,
  Radio,
  Sparkles,
  Bell,
  ArrowRight,
  CalendarCheck2,
} from 'lucide-react';
import DashboardLayout from '../../components/common/DashboardLayout';
import StatCard from '../../components/common/StatCard';
import StatusBadge from '../../components/common/StatusBadge';
import EmptyState from '../../components/common/EmptyState';
import { SkeletonCards } from '../../components/common/LoadingSpinner';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import { useNotifications } from '../../context/NotificationContext';
import { formatDateReadable, formatTime12h, formatRelativeTime } from '../../utils/formatters';

const CustomerDashboard = () => {
  const { user } = useAuth();
  const { socket } = useSocket();
  const { notifications } = useNotifications();
  const [activeToken, setActiveToken] = useState(null);
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadDashboard = useCallback(async () => {
    try {
      const [tokenRes, apptRes] = await Promise.all([
        api.get('/queue/my-token'),
        api.get('/appointments/my'),
      ]);
      setActiveToken(tokenRes.data.data.activeToken || null);
      setAppointments(apptRes.data.data.appointments || []);
    } catch {
      // Errors surfaced gracefully via empty states
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  // Real-time refresh when personal token status or position changes
  useEffect(() => {
    if (!socket) return undefined;
    const handleUpdate = () => loadDashboard();
    socket.on('token:updated', handleUpdate);
    socket.on('token:called', handleUpdate);
    return () => {
      socket.off('token:updated', handleUpdate);
      socket.off('token:called', handleUpdate);
    };
  }, [socket, loadDashboard]);

  const upcomingAppt = appointments.find((a) => ['CONFIRMED', 'IN_PROGRESS'].includes(a.status));
  const completedCount = appointments.filter((a) => a.status === 'COMPLETED').length;
  const recentNotifications = notifications.slice(0, 4);

  return (
    <DashboardLayout
      title={`Welcome, ${user?.name?.split(' ')[0] || 'there'}`}
      subtitle="Track your live digital token, upcoming bookings, and AI recommendations"
      actions={
        <Link to="/book" className="btn-primary py-2">
          <CalendarPlus className="h-4 w-4" />
          <span className="hidden sm:inline">Book Appointment</span>
        </Link>
      }
    >
      {loading ? (
        <SkeletonCards count={4} />
      ) : (
        <div className="space-y-6">
          {/* KPI Summary Cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard
              title="Active Token"
              value={activeToken ? activeToken.tokenNumber : 'None'}
              subtitle={activeToken ? activeToken.service?.name : 'No active queue token'}
              icon={Ticket}
              color="indigo"
              badge={activeToken ? <StatusBadge status={activeToken.status} /> : null}
            />
            <StatCard
              title="Queue Position"
              value={
                activeToken?.status === 'SERVING'
                  ? 'Now!'
                  : activeToken?.estimate
                    ? `#${activeToken.estimate.queuePosition}`
                    : '—'
              }
              subtitle={
                activeToken?.status === 'SERVING'
                  ? `Proceed to ${activeToken.service?.counterLabel}`
                  : activeToken?.estimate
                    ? `${activeToken.estimate.customersAhead} ahead of you`
                    : 'Book a slot to join queue'
              }
              icon={Users}
              color="purple"
            />
            <StatCard
              title="Est. Waiting Time"
              value={
                activeToken?.estimate
                  ? activeToken.status === 'SERVING'
                    ? '0 min'
                    : `~${activeToken.estimate.estimatedMinutes} min`
                  : '—'
              }
              subtitle={
                activeToken?.estimate
                  ? 'Approximate backend estimate'
                  : 'Calculated live on booking'
              }
              icon={Clock}
              color="amber"
            />
            <StatCard
              title="Completed Visits"
              value={completedCount}
              subtitle={`${appointments.length} total appointments`}
              icon={CalendarCheck2}
              color="emerald"
            />
          </div>

          {/* Highlight Banner: Active Token or CTA */}
          {activeToken ? (
            <div className="overflow-hidden rounded-2xl bg-gradient-to-r from-indigo-600 via-indigo-700 to-purple-700 p-6 text-white shadow-lg">
              <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                <div>
                  <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold">
                    <Radio className="h-3.5 w-3.5 animate-pulse" />
                    {activeToken.status === 'SERVING' ? 'Your turn has arrived!' : 'Live Queue Active'}
                  </div>
                  <h2 className="mt-3 text-3xl font-extrabold tracking-tight">
                    Token {activeToken.tokenNumber}
                  </h2>
                  <p className="mt-1 text-sm text-indigo-100">
                    {activeToken.service?.name} • {activeToken.service?.counterLabel} •{' '}
                    {activeToken.appointment ? formatTime12h(activeToken.appointment.appointmentTime) : ''}
                  </p>
                  <p className="mt-2 text-xs text-indigo-100">
                    Currently serving:{' '}
                    <span className="font-bold text-white">
                      {activeToken.estimate?.currentlyServingToken || 'Waiting to start'}
                    </span>
                    {activeToken.status === 'WAITING' && activeToken.estimate && (
                      <> • Approx. wait: <span className="font-bold text-white">~{activeToken.estimate.estimatedMinutes} min</span></>
                    )}
                  </p>
                </div>
                <div className="flex flex-wrap gap-3">
                  <Link
                    to={`/live-queue?serviceId=${activeToken.service?._id}&date=${activeToken.queueDate}`}
                    className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-indigo-700 shadow-sm hover:bg-indigo-50 transition"
                  >
                    <Radio className="h-4 w-4" />
                    Track Live Queue
                  </Link>
                  <Link
                    to="/ai-assistant"
                    className="inline-flex items-center gap-2 rounded-xl bg-white/15 px-4 py-2.5 text-sm font-semibold text-white hover:bg-white/25 transition"
                  >
                    <Sparkles className="h-4 w-4" />
                    Ask AI Assistant
                  </Link>
                </div>
              </div>
            </div>
          ) : (
            <div className="card p-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between bg-gradient-to-r from-indigo-50/70 to-purple-50/70 border-indigo-100">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Ready to skip the line?</h2>
                <p className="mt-1 text-sm text-slate-600">
                  Book an appointment online and receive your real-time digital queue token instantly.
                </p>
              </div>
              <div className="flex gap-3">
                <Link to="/book" className="btn-primary">
                  <CalendarPlus className="h-4 w-4" />
                  Book Appointment
                </Link>
                <Link to="/ai-assistant" className="btn-secondary">
                  <Sparkles className="h-4 w-4 text-purple-600" />
                  Ask AI
                </Link>
              </div>
            </div>
          )}

          <div className="grid gap-6 lg:grid-cols-3">
            {/* Appointment History */}
            <div className="card p-6 lg:col-span-2">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-base font-bold text-slate-900">Recent & Upcoming Appointments</h3>
                  <p className="text-xs text-slate-500">
                    {upcomingAppt
                      ? `Next: ${upcomingAppt.service?.name} on ${formatDateReadable(upcomingAppt.appointmentDate)}`
                      : 'No upcoming appointments scheduled'}
                  </p>
                </div>
                <Link to="/my-appointments" className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 inline-flex items-center gap-1">
                  View all <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              {appointments.length === 0 ? (
                <EmptyState
                  icon={CalendarCheck2}
                  title="No appointments yet"
                  description="Once you book an appointment, your token and history will appear here."
                  action={
                    <Link to="/book" className="btn-primary text-xs">
                      Book Your First Appointment
                    </Link>
                  }
                />
              ) : (
                <div className="divide-y divide-slate-100">
                  {appointments.slice(0, 5).map((appt) => (
                    <div key={appt._id} className="flex flex-col gap-2 py-3.5 sm:flex-row sm:items-center sm:justify-between">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-sm text-slate-900 truncate">
                            {appt.service?.name}
                          </span>
                          {appt.token?.tokenNumber && (
                            <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-bold text-slate-700">
                              {appt.token.tokenNumber}
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 text-xs text-slate-500">
                          {formatDateReadable(appt.appointmentDate)} • {formatTime12h(appt.appointmentTime)} • {appt.service?.counterLabel}
                        </p>
                      </div>
                      <StatusBadge status={appt.status} />
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Recent Notifications */}
            <div className="card p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-base font-bold text-slate-900">Recent Alerts</h3>
                <Link to="/notifications" className="text-xs font-semibold text-indigo-600 hover:text-indigo-700">
                  View all
                </Link>
              </div>
              {recentNotifications.length === 0 ? (
                <EmptyState
                  icon={Bell}
                  title="No notifications"
                  description="Queue alerts and booking updates will appear here in real time."
                />
              ) : (
                <div className="space-y-3">
                  {recentNotifications.map((notif) => (
                    <div
                      key={notif._id}
                      className={`rounded-xl border p-3 ${
                        notif.isRead ? 'border-slate-100 bg-white' : 'border-indigo-100 bg-indigo-50/50'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-xs font-semibold text-slate-900">{notif.title}</p>
                        <span className="text-[10px] text-slate-400 shrink-0">
                          {formatRelativeTime(notif.createdAt)}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-600 line-clamp-2">{notif.message}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
};

export default CustomerDashboard;
