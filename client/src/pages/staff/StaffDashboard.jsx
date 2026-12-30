import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Radio, Users, CheckCircle2, SkipForward, Building2, ArrowRight, PlayCircle } from 'lucide-react';
import DashboardLayout from '../../components/common/DashboardLayout';
import StatCard from '../../components/common/StatCard';
import EmptyState from '../../components/common/EmptyState';
import { SkeletonCards } from '../../components/common/LoadingSpinner';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { getTodayISO, formatTime12h } from '../../utils/formatters';

const StaffDashboard = () => {
  const { user } = useAuth();
  const [services, setServices] = useState([]);
  const [queues, setQueues] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const today = getTodayISO();
      const { data } = await api.get('/services?assigned=me');
      const assigned = data.data.services || [];
      setServices(assigned);

      const queueResults = await Promise.all(
        assigned.map((svc) =>
          api
            .get(`/queue/${svc._id}?date=${today}`)
            .then((res) => res.data.data.queue)
            .catch(() => null)
        )
      );
      setQueues(queueResults.filter(Boolean));
    } catch {
      // Handled gracefully
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const totals = queues.reduce(
    (acc, q) => ({
      waiting: acc.waiting + (q.counts?.waiting || 0),
      serving: acc.serving + (q.counts?.serving || 0),
      completed: acc.completed + (q.counts?.completed || 0),
      skipped: acc.skipped + (q.counts?.skipped || 0),
    }),
    { waiting: 0, serving: 0, completed: 0, skipped: 0 }
  );

  return (
    <DashboardLayout
      title={`Staff Console — ${user?.name?.split(' ')[0]}`}
      subtitle="Manage your assigned service queues and serve today's appointments"
      actions={
        <Link to="/staff/queue" className="btn-primary py-2">
          <Radio className="h-4 w-4" />
          <span className="hidden sm:inline">Manage Queue</span>
        </Link>
      }
    >
      {loading ? (
        <SkeletonCards count={4} />
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard title="Waiting Today" value={totals.waiting} subtitle="Across assigned queues" icon={Users} color="amber" />
            <StatCard title="Currently Serving" value={totals.serving} subtitle="Active at counters" icon={PlayCircle} color="indigo" />
            <StatCard title="Completed Today" value={totals.completed} subtitle="Successfully served" icon={CheckCircle2} color="emerald" />
            <StatCard title="Skipped Today" value={totals.skipped} subtitle="Available to recall" icon={SkipForward} color="rose" />
          </div>

          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-slate-900">Your Assigned Service Queues</h2>
              <span className="text-xs font-medium text-slate-500">{services.length} assigned</span>
            </div>

            {services.length === 0 ? (
              <EmptyState
                icon={Building2}
                title="No services assigned yet"
                description="Ask an administrator to assign one or more services to your staff account."
              />
            ) : (
              <div className="grid gap-5 md:grid-cols-2">
                {queues.map((q) => (
                  <div key={q.service._id} className="card p-6 flex flex-col justify-between">
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span className="text-xs font-semibold uppercase tracking-wide text-indigo-600">
                            {q.service.counterLabel}
                          </span>
                          <h3 className="mt-1 text-lg font-bold text-slate-900">{q.service.name}</h3>
                          <p className="text-xs text-slate-500">
                            {formatTime12h(q.service.openingTime)} – {formatTime12h(q.service.closingTime)} • Avg {q.service.averageServiceDuration}m
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="text-[11px] font-semibold uppercase text-slate-400">Serving</p>
                          <p className="text-xl font-extrabold text-indigo-600">
                            {q.currentlyServing?.tokenNumber || '—'}
                          </p>
                        </div>
                      </div>

                      <div className="mt-5 grid grid-cols-4 gap-2 text-center">
                        <div className="rounded-xl bg-amber-50 p-2.5">
                          <p className="text-lg font-bold text-amber-700">{q.counts.waiting}</p>
                          <p className="text-[10px] font-semibold text-amber-600 uppercase">Waiting</p>
                        </div>
                        <div className="rounded-xl bg-indigo-50 p-2.5">
                          <p className="text-lg font-bold text-indigo-700">{q.counts.serving}</p>
                          <p className="text-[10px] font-semibold text-indigo-600 uppercase">Serving</p>
                        </div>
                        <div className="rounded-xl bg-emerald-50 p-2.5">
                          <p className="text-lg font-bold text-emerald-700">{q.counts.completed}</p>
                          <p className="text-[10px] font-semibold text-emerald-600 uppercase">Done</p>
                        </div>
                        <div className="rounded-xl bg-orange-50 p-2.5">
                          <p className="text-lg font-bold text-orange-700">{q.counts.skipped}</p>
                          <p className="text-[10px] font-semibold text-orange-600 uppercase">Skipped</p>
                        </div>
                      </div>
                    </div>

                    <Link
                      to={`/staff/queue?serviceId=${q.service._id}`}
                      className="btn-primary mt-5 w-full text-sm"
                    >
                      Open Queue Console
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </DashboardLayout>
  );
};

export default StaffDashboard;
