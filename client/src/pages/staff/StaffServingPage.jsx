import { useEffect, useState, useCallback } from 'react';
import { MonitorCheck, Building2 } from 'lucide-react';
import DashboardLayout from '../../components/common/DashboardLayout';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import EmptyState from '../../components/common/EmptyState';
import api from '../../services/api';
import { getTodayISO, formatRelativeTime } from '../../utils/formatters';

const StaffServingPage = () => {
  const [queues, setQueues] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const today = getTodayISO();
      const { data } = await api.get('/services?assigned=me');
      const assigned = data.data.services || [];
      const results = await Promise.all(
        assigned.map((svc) =>
          api.get(`/queue/${svc._id}?date=${today}`).then((r) => r.data.data.queue).catch(() => null)
        )
      );
      setQueues(results.filter(Boolean));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <DashboardLayout
      title="Current Serving Display"
      subtitle="Live overview of active serving tokens across your assigned counters"
    >
      {loading ? (
        <LoadingSpinner label="Loading active counters..." />
      ) : queues.length === 0 ? (
        <EmptyState icon={Building2} title="No assigned services" description="No counters are currently assigned to you." />
      ) : (
        <div className="grid gap-6 md:grid-cols-2">
          {queues.map((q) => {
            const serving = q.currentlyServingDetailed;
            return (
              <div
                key={q.service._id}
                className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-soft"
              >
                <div className="bg-gradient-to-r from-indigo-600 to-purple-600 px-6 py-4 text-white flex items-center justify-between">
                  <div>
                    <p className="text-xs uppercase tracking-wider text-indigo-100">{q.service.counterLabel}</p>
                    <h2 className="text-lg font-bold">{q.service.name}</h2>
                  </div>
                  <MonitorCheck className="h-6 w-6 text-indigo-200" />
                </div>
                <div className="p-8 text-center">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Now Serving</p>
                  <p className="mt-2 text-6xl font-extrabold tracking-tight text-indigo-600">
                    {serving ? serving.tokenNumber : '—'}
                  </p>
                  {serving ? (
                    <div className="mt-4 space-y-1">
                      <p className="text-base font-semibold text-slate-900">{serving.customer?.name}</p>
                      <p className="text-xs text-slate-500">Called {formatRelativeTime(serving.calledAt)}</p>
                    </div>
                  ) : (
                    <p className="mt-4 text-sm text-slate-500">
                      Counter idle • {q.counts.waiting} waiting in queue
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </DashboardLayout>
  );
};

export default StaffServingPage;
