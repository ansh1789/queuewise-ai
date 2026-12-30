import { useEffect, useState, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  Play,
  CheckCircle2,
  SkipForward,
  RotateCcw,
  RefreshCw,
  Phone,
  Mail,
  Building2,
} from 'lucide-react';
import DashboardLayout from '../../components/common/DashboardLayout';
import StatusBadge from '../../components/common/StatusBadge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import EmptyState from '../../components/common/EmptyState';
import api from '../../services/api';
import { useSocket } from '../../context/SocketContext';
import { getTodayISO, formatTime12h } from '../../utils/formatters';

const StaffQueuePage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { socket, joinServiceRoom, leaveServiceRoom } = useSocket();

  const [services, setServices] = useState([]);
  const [selectedServiceId, setSelectedServiceId] = useState(searchParams.get('serviceId') || '');
  const [selectedDate, setSelectedDate] = useState(searchParams.get('date') || getTodayISO());
  const [queue, setQueue] = useState(null);
  const [loading, setLoading] = useState(true);
  const [acting, setActing] = useState(false);

  useEffect(() => {
    const loadServices = async () => {
      try {
        const { data } = await api.get('/services?assigned=me');
        const list = data.data.services || [];
        setServices(list);
        if (!selectedServiceId && list.length > 0) {
          setSelectedServiceId(list[0]._id);
        }
      } catch (err) {
        toast.error(err.friendlyMessage || 'Could not load assigned services');
      } finally {
        setLoading(false);
      }
    };
    loadServices();
  }, [selectedServiceId]);

  const fetchQueue = useCallback(async () => {
    if (!selectedServiceId) return;
    setLoading(true);
    try {
      const { data } = await api.get(`/queue/${selectedServiceId}?date=${selectedDate}`);
      setQueue(data.data.queue);
    } catch (err) {
      toast.error(err.friendlyMessage || 'Failed to load queue');
      setQueue(null);
    } finally {
      setLoading(false);
    }
  }, [selectedServiceId, selectedDate]);

  useEffect(() => {
    fetchQueue();
  }, [fetchQueue]);

  useEffect(() => {
    if (!socket || !selectedServiceId) return undefined;
    joinServiceRoom(selectedServiceId, selectedDate);

    const handleStaffUpdate = (snapshot) => {
      if (snapshot?.service?._id === selectedServiceId && snapshot?.queueDate === selectedDate) {
        setQueue(snapshot);
      }
    };
    socket.on('queue:staff-updated', handleStaffUpdate);
    return () => {
      socket.off('queue:staff-updated', handleStaffUpdate);
      leaveServiceRoom(selectedServiceId, selectedDate);
    };
  }, [socket, selectedServiceId, selectedDate, joinServiceRoom, leaveServiceRoom]);

  const performAction = async (endpoint, payload) => {
    setActing(true);
    try {
      const { data } = await api.post(endpoint, {
        serviceId: selectedServiceId,
        queueDate: selectedDate,
        ...payload,
      });
      toast.success(data.message || 'Queue updated.');
      if (data.data?.queue) setQueue(data.data.queue);
      else await fetchQueue();
    } catch (err) {
      toast.error(err.friendlyMessage || 'Queue action failed.');
    } finally {
      setActing(false);
    }
  };

  const current = queue?.currentlyServingDetailed || null;
  const allTokens = queue?.tokens || [];

  return (
    <DashboardLayout
      title="Manage Live Queue"
      subtitle="Call, complete, skip, and recall digital tokens in real time"
      actions={
        <button type="button" onClick={fetchQueue} className="btn-secondary py-2 text-xs">
          <RefreshCw className="h-3.5 w-3.5" />
          Refresh
        </button>
      }
    >
      <div className="card p-4 mb-6 flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="flex-1">
          <label className="label">Assigned Service</label>
          <select
            value={selectedServiceId}
            onChange={(e) => {
              setSelectedServiceId(e.target.value);
              setSearchParams({ serviceId: e.target.value, date: selectedDate });
            }}
            className="input-field"
          >
            {services.length === 0 && <option value="">No assigned services</option>}
            {services.map((s) => (
              <option key={s._id} value={s._id}>
                {s.name} ({s.counterLabel})
              </option>
            ))}
          </select>
        </div>
        <div className="sm:w-52">
          <label className="label">Queue Date</label>
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => {
              setSelectedDate(e.target.value);
              setSearchParams({ serviceId: selectedServiceId, date: e.target.value });
            }}
            className="input-field"
          />
        </div>
      </div>

      {services.length === 0 ? (
        <EmptyState
          icon={Building2}
          title="No services assigned"
          description="Contact an administrator to assign services to your account."
        />
      ) : loading ? (
        <LoadingSpinner label="Loading service queue..." />
      ) : !queue ? (
        <EmptyState icon={Building2} title="Queue unavailable" description="Select a valid service and date." />
      ) : (
        <div className="space-y-6">
          {/* Active Control Panel */}
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="card p-6 lg:col-span-7 bg-gradient-to-br from-slate-900 to-indigo-950 text-white border-0">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-indigo-300">
                  Currently Serving • {queue.service.counterLabel}
                </span>
                {current && (
                  <span className="rounded-full bg-emerald-500/20 border border-emerald-400/30 px-2.5 py-0.5 text-xs font-semibold text-emerald-300">
                    Active
                  </span>
                )}
              </div>

              {current ? (
                <div className="mt-4">
                  <p className="text-5xl font-extrabold tracking-tight">{current.tokenNumber}</p>
                  <div className="mt-4 rounded-2xl bg-white/10 p-4 text-sm space-y-1">
                    <p className="font-bold text-white text-base">{current.customer?.name || 'Customer'}</p>
                    <div className="flex flex-wrap gap-4 text-xs text-indigo-100">
                      {current.customer?.phone && (
                        <span className="inline-flex items-center gap-1"><Phone className="h-3.5 w-3.5" /> {current.customer.phone}</span>
                      )}
                      {current.customer?.email && (
                        <span className="inline-flex items-center gap-1"><Mail className="h-3.5 w-3.5" /> {current.customer.email}</span>
                      )}
                    </div>
                    {current.appointment?.notes && (
                      <p className="pt-2 text-xs text-indigo-200 italic">&ldquo;{current.appointment.notes}&rdquo;</p>
                    )}
                  </div>
                </div>
              ) : (
                <div className="py-8">
                  <p className="text-3xl font-bold text-slate-300">No token serving</p>
                  <p className="mt-1 text-sm text-indigo-200">
                    {queue.counts.waiting > 0
                      ? `Click "Call Next Token" to serve the next of ${queue.counts.waiting} waiting customers.`
                      : 'No waiting customers in queue right now.'}
                  </p>
                </div>
              )}

              <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
                <button
                  type="button"
                  disabled={acting || Boolean(current) || queue.counts.waiting === 0}
                  onClick={() => performAction('/queue/call-next', {})}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-indigo-500 px-3 py-2.5 text-xs font-bold text-white transition hover:bg-indigo-400 disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <Play className="h-4 w-4" />
                  Call Next
                </button>
                <button
                  type="button"
                  disabled={acting || !current}
                  onClick={() => performAction('/queue/complete', { tokenId: current?._id })}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-500 px-3 py-2.5 text-xs font-bold text-white transition hover:bg-emerald-400 disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  Complete
                </button>
                <button
                  type="button"
                  disabled={acting || !current}
                  onClick={() => performAction('/queue/skip', { tokenId: current?._id })}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-amber-500 px-3 py-2.5 text-xs font-bold text-white transition hover:bg-amber-400 disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <SkipForward className="h-4 w-4" />
                  Skip
                </button>
                <button
                  type="button"
                  disabled={acting || !current}
                  onClick={() => performAction('/queue/recall', { tokenId: current?._id })}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-white/15 px-3 py-2.5 text-xs font-bold text-white transition hover:bg-white/25 disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <RotateCcw className="h-4 w-4" />
                  Recall
                </button>
              </div>
            </div>

            {/* Live Counters */}
            <div className="lg:col-span-5 grid grid-cols-2 gap-4">
              <div className="card p-5 flex flex-col justify-center">
                <p className="text-xs font-semibold uppercase text-slate-400">Waiting</p>
                <p className="mt-1 text-3xl font-extrabold text-amber-600">{queue.counts.waiting}</p>
              </div>
              <div className="card p-5 flex flex-col justify-center">
                <p className="text-xs font-semibold uppercase text-slate-400">Completed</p>
                <p className="mt-1 text-3xl font-extrabold text-emerald-600">{queue.counts.completed}</p>
              </div>
              <div className="card p-5 flex flex-col justify-center">
                <p className="text-xs font-semibold uppercase text-slate-400">Skipped</p>
                <p className="mt-1 text-3xl font-extrabold text-orange-600">{queue.counts.skipped}</p>
              </div>
              <div className="card p-5 flex flex-col justify-center">
                <p className="text-xs font-semibold uppercase text-slate-400">Cancelled</p>
                <p className="mt-1 text-3xl font-extrabold text-rose-600">{queue.counts.cancelled}</p>
              </div>
            </div>
          </div>

          {/* All Tokens Table */}
          <div className="card overflow-hidden">
            <div className="border-b border-slate-100 px-6 py-4 flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">Queue Roster ({allTokens.length} tokens)</h3>
              <span className="text-xs text-slate-500">Avg. duration: {queue.estimate?.effectiveDurationMinutes}m</span>
            </div>
            {allTokens.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500">No tokens scheduled for this date.</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                    <tr>
                      <th className="px-5 py-3">Token</th>
                      <th className="px-5 py-3">Pos</th>
                      <th className="px-5 py-3">Customer</th>
                      <th className="px-5 py-3">Slot</th>
                      <th className="px-5 py-3">Status</th>
                      <th className="px-5 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {allTokens.map((tok) => (
                      <tr key={tok._id} className={tok.status === 'SERVING' ? 'bg-indigo-50/60' : 'hover:bg-slate-50/50'}>
                        <td className="px-5 py-3.5 font-extrabold text-slate-900">{tok.tokenNumber}</td>
                        <td className="px-5 py-3.5 text-slate-600">{tok.position > 0 ? `#${tok.position}` : '—'}</td>
                        <td className="px-5 py-3.5">
                          <p className="font-semibold text-slate-900">{tok.customer?.name || 'Customer'}</p>
                          <p className="text-xs text-slate-500">{tok.customer?.phone}</p>
                        </td>
                        <td className="px-5 py-3.5 text-slate-600">
                          {tok.appointment?.appointmentTime ? formatTime12h(tok.appointment.appointmentTime) : '—'}
                        </td>
                        <td className="px-5 py-3.5"><StatusBadge status={tok.status} /></td>
                        <td className="px-5 py-3.5 text-right">
                          {tok.status === 'SKIPPED' && (
                            <button
                              type="button"
                              disabled={acting || Boolean(current)}
                              onClick={() => performAction('/queue/recall', { tokenId: tok._id })}
                              className="btn-secondary py-1.5 px-3 text-xs"
                            >
                              <RotateCcw className="h-3.5 w-3.5" />
                              Recall
                            </button>
                          )}
                          {tok.status === 'WAITING' && (
                            <button
                              type="button"
                              disabled={acting}
                              onClick={() => performAction('/queue/skip', { tokenId: tok._id })}
                              className="text-xs font-semibold text-orange-600 hover:text-orange-700 px-2 py-1"
                            >
                              Skip
                            </button>
                          )}
                          {tok.status === 'COMPLETED' && tok.actualDurationMinutes && (
                            <span className="text-xs text-slate-400">{tok.actualDurationMinutes}m</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </DashboardLayout>
  );
};

export default StaffQueuePage;
