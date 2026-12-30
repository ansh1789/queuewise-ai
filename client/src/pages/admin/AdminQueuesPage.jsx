import { useEffect, useState, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Play, CheckCircle2, SkipForward, RotateCcw, RefreshCw } from 'lucide-react';
import DashboardLayout from '../../components/common/DashboardLayout';
import StatusBadge from '../../components/common/StatusBadge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import api from '../../services/api';
import { useSocket } from '../../context/SocketContext';
import { getTodayISO, formatTime12h } from '../../utils/formatters';

const AdminQueuesPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { socket, joinServiceRoom, leaveServiceRoom } = useSocket();

  const [services, setServices] = useState([]);
  const [selectedServiceId, setSelectedServiceId] = useState(searchParams.get('serviceId') || '');
  const [selectedDate, setSelectedDate] = useState(getTodayISO());
  const [queue, setQueue] = useState(null);
  const [loading, setLoading] = useState(true);
  const [acting, setActing] = useState(false);

  useEffect(() => {
    api.get('/services?includeInactive=true').then((res) => {
      const list = res.data.data.services || [];
      setServices(list);
      if (!selectedServiceId && list.length > 0) {
        setSelectedServiceId(list[0]._id);
      }
    });
  }, [selectedServiceId]);

  const fetchQueue = useCallback(async () => {
    if (!selectedServiceId) return;
    setLoading(true);
    try {
      const { data } = await api.get(`/queue/${selectedServiceId}?date=${selectedDate}`);
      setQueue(data.data.queue);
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
    const onStaffUpdate = (snapshot) => {
      if (snapshot?.service?._id === selectedServiceId && snapshot?.queueDate === selectedDate) {
        setQueue(snapshot);
      }
    };
    socket.on('queue:staff-updated', onStaffUpdate);
    return () => {
      socket.off('queue:staff-updated', onStaffUpdate);
      leaveServiceRoom(selectedServiceId, selectedDate);
    };
  }, [socket, selectedServiceId, selectedDate, joinServiceRoom, leaveServiceRoom]);

  const act = async (endpoint, payload = {}) => {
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
      toast.error(err.friendlyMessage || 'Action failed');
    } finally {
      setActing(false);
    }
  };

  const current = queue?.currentlyServingDetailed || null;

  return (
    <DashboardLayout
      title="Queue Monitoring"
      subtitle="Monitor and oversee live queues across every organization service"
      actions={
        <button type="button" onClick={fetchQueue} className="btn-secondary py-2 text-xs">
          <RefreshCw className="h-3.5 w-3.5" /> Refresh
        </button>
      }
    >
      <div className="card p-4 mb-6 flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="flex-1">
          <label className="label">Service Queue</label>
          <select
            value={selectedServiceId}
            onChange={(e) => {
              setSelectedServiceId(e.target.value);
              setSearchParams({ serviceId: e.target.value });
            }}
            className="input-field"
          >
            {services.map((s) => (
              <option key={s._id} value={s._id}>
                {s.name} ({s.counterLabel}){!s.isActive ? ' [Inactive]' : ''}
              </option>
            ))}
          </select>
        </div>
        <div className="sm:w-52">
          <label className="label">Queue Date</label>
          <input type="date" value={selectedDate} onChange={(e) => setSelectedDate(e.target.value)} className="input-field" />
        </div>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading live queue..." />
      ) : queue ? (
        <div className="space-y-6">
          <div className="card p-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between bg-slate-900 text-white border-0">
            <div>
              <p className="text-xs font-semibold uppercase text-indigo-300">Currently Serving • {queue.service.name}</p>
              <p className="mt-1 text-4xl font-extrabold">{current ? current.tokenNumber : '—'}</p>
              <p className="mt-1 text-xs text-slate-300">
                {current ? `${current.customer?.name} • ${current.customer?.phone}` : `${queue.counts.waiting} waiting in queue`}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={acting || Boolean(current) || queue.counts.waiting === 0}
                onClick={() => act('/queue/call-next')}
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-500 px-4 py-2 text-xs font-bold hover:bg-indigo-400 disabled:opacity-40"
              >
                <Play className="h-4 w-4" /> Call Next
              </button>
              <button
                type="button"
                disabled={acting || !current}
                onClick={() => act('/queue/complete', { tokenId: current?._id })}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-bold hover:bg-emerald-400 disabled:opacity-40"
              >
                <CheckCircle2 className="h-4 w-4" /> Complete
              </button>
              <button
                type="button"
                disabled={acting || !current}
                onClick={() => act('/queue/skip', { tokenId: current?._id })}
                className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-4 py-2 text-xs font-bold hover:bg-amber-400 disabled:opacity-40"
              >
                <SkipForward className="h-4 w-4" /> Skip
              </button>
              <button
                type="button"
                disabled={acting || !current}
                onClick={() => act('/queue/recall', { tokenId: current?._id })}
                className="inline-flex items-center gap-1.5 rounded-xl bg-white/15 px-4 py-2 text-xs font-bold hover:bg-white/25 disabled:opacity-40"
              >
                <RotateCcw className="h-4 w-4" /> Recall
              </button>
            </div>
          </div>

          <div className="card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-5 py-3">Token</th>
                    <th className="px-5 py-3">Customer</th>
                    <th className="px-5 py-3">Slot</th>
                    <th className="px-5 py-3">Position</th>
                    <th className="px-5 py-3">Status</th>
                    <th className="px-5 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {(queue.tokens || []).map((tok) => (
                    <tr key={tok._id} className={tok.status === 'SERVING' ? 'bg-indigo-50/50' : ''}>
                      <td className="px-5 py-3.5 font-extrabold text-slate-900">{tok.tokenNumber}</td>
                      <td className="px-5 py-3.5">
                        <p className="font-semibold text-slate-900">{tok.customer?.name}</p>
                        <p className="text-xs text-slate-500">{tok.customer?.phone}</p>
                      </td>
                      <td className="px-5 py-3.5 text-slate-600">
                        {tok.appointment?.appointmentTime ? formatTime12h(tok.appointment.appointmentTime) : '—'}
                      </td>
                      <td className="px-5 py-3.5 text-slate-600">{tok.position > 0 ? `#${tok.position}` : '—'}</td>
                      <td className="px-5 py-3.5"><StatusBadge status={tok.status} /></td>
                      <td className="px-5 py-3.5 text-right">
                        {tok.status === 'SKIPPED' && (
                          <button
                            type="button"
                            disabled={acting || Boolean(current)}
                            onClick={() => act('/queue/recall', { tokenId: tok._id })}
                            className="btn-secondary py-1 px-2.5 text-xs"
                          >
                            Recall
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                  {(!queue.tokens || queue.tokens.length === 0) && (
                    <tr>
                      <td colSpan={6} className="px-5 py-8 text-center text-slate-500">
                        No tokens scheduled for this service on {selectedDate}.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : null}
    </DashboardLayout>
  );
};

export default AdminQueuesPage;
