import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  UserCog,
  CalendarCheck2,
  Radio,
  CheckCircle2,
  XCircle,
  Sparkles,
  BarChart3,
  ArrowRight,
  Layers,
} from 'lucide-react';
import DashboardLayout from '../../components/common/DashboardLayout';
import StatCard from '../../components/common/StatCard';
import { SkeletonCards } from '../../components/common/LoadingSpinner';
import api from '../../services/api';

const AdminDashboard = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/admin/dashboard')
      .then((res) => setData(res.data.data))
      .finally(() => setLoading(false));
  }, []);

  const stats = data?.stats || {};
  const liveQueues = data?.liveQueues || [];

  return (
    <DashboardLayout
      title="Admin Dashboard"
      subtitle="System-wide overview of customers, staff, services, and real-time queues"
      actions={
        <Link to="/admin/analytics" className="btn-primary py-2">
          <BarChart3 className="h-4 w-4" />
          <span className="hidden sm:inline">Analytics & AI</span>
        </Link>
      }
    >
      {loading ? (
        <SkeletonCards count={8} />
      ) : (
        <div className="space-y-6">
          {/* KPI Grid */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard title="Total Customers" value={stats.totalCustomers ?? 0} subtitle="Registered accounts" icon={Users} color="indigo" />
            <StatCard title="Total Staff" value={stats.totalStaff ?? 0} subtitle="Queue operators" icon={UserCog} color="purple" />
            <StatCard title="Today's Appointments" value={stats.todayAppointments ?? 0} subtitle={`${stats.totalAppointments ?? 0} all-time bookings`} icon={CalendarCheck2} color="sky" />
            <StatCard title="Active Queue Count" value={stats.activeQueueCount ?? 0} subtitle={`${stats.waitingTokens ?? 0} waiting • ${stats.servingTokens ?? 0} serving`} icon={Radio} color="amber" />
            <StatCard title="Completed Bookings" value={stats.completedAppointments ?? 0} subtitle="All-time completed" icon={CheckCircle2} color="emerald" />
            <StatCard title="Cancelled Bookings" value={stats.cancelledAppointments ?? 0} subtitle={`${stats.skippedAppointments ?? 0} skipped`} icon={XCircle} color="rose" />
            <StatCard title="Active Services" value={stats.activeServices ?? 0} subtitle={`${stats.totalServices ?? 0} total configured`} icon={Layers} color="indigo" />
            <StatCard
              title="AI Insights"
              value="Gemini"
              subtitle="Peak hours & bottleneck reports"
              icon={Sparkles}
              color="purple"
              badge={
                <Link to="/admin/analytics" className="text-xs font-semibold text-purple-600 hover:text-purple-700 inline-flex items-center gap-1">
                  Generate Insights <ArrowRight className="h-3 w-3" />
                </Link>
              }
            />
          </div>

          {/* Live Queues Overview */}
          <div className="card overflow-hidden">
            <div className="border-b border-slate-100 px-6 py-4 flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-slate-900">Today&apos;s Live Queue Status</h2>
                <p className="text-xs text-slate-500">Live snapshot from MongoDB across active services</p>
              </div>
              <Link to="/admin/queues" className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 inline-flex items-center gap-1">
                Monitor all <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-6 py-3">Service</th>
                    <th className="px-6 py-3">Now Serving</th>
                    <th className="px-6 py-3">Waiting</th>
                    <th className="px-6 py-3">Completed</th>
                    <th className="px-6 py-3">Est. Queue Wait</th>
                    <th className="px-6 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {liveQueues.map((q) => (
                    <tr key={q._id} className="hover:bg-slate-50/50">
                      <td className="px-6 py-3.5">
                        <p className="font-semibold text-slate-900">{q.name}</p>
                        <p className="text-xs text-slate-500">{q.counterLabel} • {q.category}</p>
                      </td>
                      <td className="px-6 py-3.5">
                        <span className="font-extrabold text-indigo-600">
                          {q.currentlyServingToken || '—'}
                        </span>
                      </td>
                      <td className="px-6 py-3.5">
                        <span className="rounded-full bg-amber-50 border border-amber-200 px-2.5 py-0.5 text-xs font-bold text-amber-700">
                          {q.waiting}
                        </span>
                      </td>
                      <td className="px-6 py-3.5 text-emerald-700 font-semibold">{q.completed}</td>
                      <td className="px-6 py-3.5 text-slate-600">~{q.estimatedWaitMinutes} min</td>
                      <td className="px-6 py-3.5 text-right">
                        <Link
                          to={`/admin/queues?serviceId=${q._id}`}
                          className="text-xs font-semibold text-indigo-600 hover:text-indigo-700"
                        >
                          Manage
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Quick Admin Actions */}
          <div className="grid gap-4 sm:grid-cols-3">
            <Link to="/admin/services" className="card p-5 hover:border-indigo-300 transition flex items-center justify-between">
              <div>
                <p className="font-bold text-slate-900">Manage Services</p>
                <p className="text-xs text-slate-500 mt-0.5">Configure hours, durations & staff</p>
              </div>
              <ArrowRight className="h-4 w-4 text-slate-400" />
            </Link>
            <Link to="/admin/staff" className="card p-5 hover:border-indigo-300 transition flex items-center justify-between">
              <div>
                <p className="font-bold text-slate-900">Manage Staff</p>
                <p className="text-xs text-slate-500 mt-0.5">Create operator accounts & view desks</p>
              </div>
              <ArrowRight className="h-4 w-4 text-slate-400" />
            </Link>
            <Link to="/admin/analytics" className="card p-5 hover:border-purple-300 transition flex items-center justify-between bg-purple-50/40">
              <div>
                <p className="font-bold text-purple-900">Gemini AI Reports</p>
                <p className="text-xs text-purple-700 mt-0.5">Automated peak-hour & delay insights</p>
              </div>
              <Sparkles className="h-4 w-4 text-purple-600" />
            </Link>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
};

export default AdminDashboard;
