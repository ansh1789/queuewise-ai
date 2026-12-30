import { useEffect, useState, useCallback } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { Radio, Clock, Users, Ticket, RefreshCw, CalendarPlus, CheckCircle2 } from 'lucide-react';
import DashboardLayout from '../../components/common/DashboardLayout';
import StatusBadge from '../../components/common/StatusBadge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import EmptyState from '../../components/common/EmptyState';
import api from '../../services/api';
import { useSocket } from '../../context/SocketContext';
import { getTodayISO, formatTime12h, formatDateReadable } from '../../utils/formatters';

const LiveQueuePage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { socket, connected, joinServiceRoom, leaveServiceRoom } = useSocket();

  const [services, setServices] = useState([]);
  const [selectedServiceId, setSelectedServiceId] = useState(searchParams.get('serviceId') || '');
  const [selectedDate, setSelectedDate] = useState(searchParams.get('date') || getTodayISO());
  const [queue, setQueue] = useState(null);
  const [myTokens, setMyTokens] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadServicesAndTokens = useCallback(async () => {
    try {
      const [svcRes, tokRes] = await Promise.all([
        api.get('/services'),
        api.get('/queue/my-token'),
      ]);
      const svcList = svcRes.data.data.services || [];
      setServices(svcList);
      setMyTokens(tokRes.data.data.tokens || []);

      if (!selectedServiceId) {
        const active = tokRes.data.data.activeToken;
        if (active?.service?._id) {
          setSelectedServiceId(active.service._id);
          if (active.queueDate) setSelectedDate(active.queueDate);
        } else if (svcList.length > 0) {
          setSelectedServiceId(svcList[0]._id);
        }
      }
    } catch {
      // Handled gracefully
    }
  }, [selectedServiceId]);

  useEffect(() => {
    loadServicesAndTokens();
  }, [loadServicesAndTokens]);

  const fetchQueue = useCallback(async () => {
    if (!selectedServiceId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [qRes, tokRes] = await Promise.all([
        api.get(`/queue/${selectedServiceId}?date=${selectedDate}`),
        api.get('/queue/my-token'),
      ]);
      setQueue(qRes.data.data.queue);
      setMyTokens(tokRes.data.data.tokens || []);
    } catch {
      setQueue(null);
    } finally {
      setLoading(false);
    }
  }, [selectedServiceId, selectedDate]);

  useEffect(() => {
    fetchQueue();
  }, [fetchQueue]);

  // Subscribe to real-time Socket.IO updates for this service & date room
  useEffect(() => {
    if (!socket || !selectedServiceId) return undefined;

    joinServiceRoom(selectedServiceId, selectedDate);

    const handleQueueUpdate = (snapshot) => {
      if (snapshot?.service?._id === selectedServiceId && snapshot?.queueDate === selectedDate) {
        setQueue(snapshot);
      }
    };

    const handleTokenUpdate = () => {
      api
        .get('/queue/my-token')
        .then((res) => setMyTokens(res.data.data.tokens || []))
        .catch(() => {});
    };

    const handleReconnect = () => {
      joinServiceRoom(selectedServiceId, selectedDate);
      fetchQueue();
    };

    socket.on('queue:updated', handleQueueUpdate);
    socket.on('token:updated', handleTokenUpdate);
    socket.on('token:called', handleTokenUpdate);
    socket.on('connect', handleReconnect);

    return () => {
      socket.off('queue:updated', handleQueueUpdate);
      socket.off('token:updated', handleTokenUpdate);
      socket.off('token:called', handleTokenUpdate);
      socket.off('connect', handleReconnect);
      leaveServiceRoom(selectedServiceId, selectedDate);
    };
  }, [socket, selectedServiceId, selectedDate, joinServiceRoom, leaveServiceRoom, fetchQueue]);

  const handleServiceChange = (id) => {
    setSelectedServiceId(id);
    setSearchParams({ serviceId: id, date: selectedDate });
  };

  const handleDateChange = (date) => {
    setSelectedDate(date);
    setSearchParams({ serviceId: selectedServiceId, date });
  };

  const myTokenInQueue = myTokens.find(
    (t) =>
      t.service?._id === selectedServiceId &&
      t.queueDate === selectedDate &&
      ['WAITING', 'SERVING'].includes(t.status)
  );

  const myWaitingEntry = myTokenInQueue
    ? queue?.waitingList?.find((w) => w._id === myTokenInQueue._id)
    : null;

  return (
    <DashboardLayout
      title="Live Queue Tracker"
      subtitle="Real-time serving token, queue positions, and backend-calculated waiting times"
      actions={
        <button type="button" onClick={fetchQueue} className="btn-secondary py-2 text-xs">
          <RefreshCw className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Refresh</span>
        </button>
      }
    >
      {/* Service & Date Controls */}
      <div className="card p-4 mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="grid gap-3 sm:grid-cols-2 flex-1">
          <div>
            <label className="label">Service Queue</label>
            <select
              value={selectedServiceId}
              onChange={(e) => handleServiceChange(e.target.value)}
              className="input-field"
            >
              {services.map((s) => (
                <option key={s._id} value={s._id}>
                  {s.name} ({s.counterLabel})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">Queue Date</label>
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => handleDateChange(e.target.value)}
              className="input-field"
            />
          </div>
        </div>
        <div className="flex items-center gap-2 text-xs font-semibold">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 border ${
              connected
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                : 'bg-amber-50 text-amber-700 border-amber-200'
            }`}
          >
            <Radio className={`h-3.5 w-3.5 ${connected ? 'animate-pulse' : ''}`} />
            {connected ? 'Live updates active' : 'Reconnecting...'}
          </span>
        </div>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading live queue..." />
      ) : !queue ? (
        <EmptyState
          icon={Radio}
          title="No queue available"
          description="Select a service to view its live digital token queue."
        />
      ) : (
        <div className="space-y-6">
          {/* Now Serving & My Token Hero Grid */}
          <div className="grid gap-6 md:grid-cols-2">
            <div className="rounded-3xl bg-gradient-to-br from-indigo-600 to-purple-700 p-7 text-white shadow-lg">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-indigo-100">
                  Currently Serving
                </span>
                <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-semibold">
                  {queue.service?.counterLabel}
                </span>
              </div>
              <p className="mt-4 text-5xl font-extrabold tracking-tight">
                {queue.currentlyServing ? queue.currentlyServing.tokenNumber : '—'}
              </p>
              <p className="mt-2 text-sm text-indigo-100">
                {queue.service?.name} • {formatDateReadable(queue.queueDate)}
              </p>
              {queue.currentlyServing && (
                <div className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-xs font-medium">
                  <span className="h-2 w-2 rounded-full bg-emerald-300 animate-pulse" />
                  In progress at counter
                </div>
              )}
            </div>

            <div className="card p-7 flex flex-col justify-between">
              {myTokenInQueue ? (
                <>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 inline-flex items-center gap-1.5">
                      <Ticket className="h-4 w-4 text-indigo-600" />
                      Your Queue Token
                    </span>
                    <StatusBadge status={myTokenInQueue.status} />
                  </div>
                  <p className="mt-3 text-5xl font-extrabold tracking-tight text-slate-900">
                    {myTokenInQueue.tokenNumber}
                  </p>
                  {myTokenInQueue.status === 'SERVING' ? (
                    <div className="mt-4 rounded-xl bg-emerald-50 border border-emerald-200 p-3 text-sm font-semibold text-emerald-800 flex items-center gap-2">
                      <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />
                      It&apos;s your turn! Please proceed to {queue.service?.counterLabel}.
                    </div>
                  ) : (
                    <div className="mt-4 grid grid-cols-3 gap-3 text-center">
                      <div className="rounded-xl bg-slate-50 p-3">
                        <p className="text-[11px] font-medium text-slate-500">Position</p>
                        <p className="mt-0.5 text-lg font-bold text-indigo-600">
                          #{myWaitingEntry?.position ?? myTokenInQueue.estimate?.queuePosition ?? '—'}
                        </p>
                      </div>
                      <div className="rounded-xl bg-slate-50 p-3">
                        <p className="text-[11px] font-medium text-slate-500">Ahead</p>
                        <p className="mt-0.5 text-lg font-bold text-slate-900">
                          {myWaitingEntry?.customersAhead ?? myTokenInQueue.estimate?.customersAhead ?? 0}
                        </p>
                      </div>
                      <div className="rounded-xl bg-amber-50 p-3">
                        <p className="text-[11px] font-medium text-amber-700">Est. Wait</p>
                        <p className="mt-0.5 text-lg font-bold text-amber-700">
                          ~{myWaitingEntry?.estimatedMinutes ?? myTokenInQueue.estimate?.estimatedMinutes ?? 0}m
                        </p>
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <div className="flex flex-col items-start justify-center h-full">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Your Queue Token
                  </span>
                  <p className="mt-2 text-lg font-bold text-slate-900">
                    No active token in this queue
                  </p>
                  <p className="mt-1 text-sm text-slate-500">
                    Book an appointment for {queue.service?.name} to receive a real-time digital token.
                  </p>
                  <Link
                    to={`/book?serviceId=${queue.service?._id}`}
                    className="btn-primary mt-4 text-xs"
                  >
                    <CalendarPlus className="h-4 w-4" />
                    Book This Service
                  </Link>
                </div>
              )}
            </div>
          </div>

          {/* Queue Stats Bar */}
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <div className="card p-4">
              <p className="text-xs text-slate-500 flex items-center gap-1.5">
                <Users className="h-3.5 w-3.5 text-amber-500" /> Waiting
              </p>
              <p className="mt-1 text-2xl font-bold text-slate-900">{queue.counts?.waiting || 0}</p>
            </div>
            <div className="card p-4">
              <p className="text-xs text-slate-500 flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" /> Completed
              </p>
              <p className="mt-1 text-2xl font-bold text-slate-900">{queue.counts?.completed || 0}</p>
            </div>
            <div className="card p-4">
              <p className="text-xs text-slate-500 flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-indigo-500" /> Avg. Duration
              </p>
              <p className="mt-1 text-2xl font-bold text-slate-900">
                {queue.estimate?.effectiveDurationMinutes || queue.service?.averageServiceDuration}m
              </p>
            </div>
            <div className="card p-4">
              <p className="text-xs text-slate-500">New Join Est.</p>
              <p className="mt-1 text-2xl font-bold text-indigo-600">
                ~{queue.estimate?.estimatedMinutes || 0}m
              </p>
            </div>
          </div>

          {/* Waiting List Table (Sanitized — no customer PII) */}
          <div className="card overflow-hidden">
            <div className="border-b border-slate-100 px-6 py-4 flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900">Waiting Tokens</h3>
                <p className="text-xs text-slate-500">
                  {queue.estimate?.note || 'Estimated wait times are approximate.'}
                </p>
              </div>
              <span className="text-xs font-semibold text-slate-500">
                {queue.waitingList?.length || 0} waiting
              </span>
            </div>

            {queue.waitingList?.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500">
                No waiting tokens right now. Queue is clear!
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                    <tr>
                      <th className="px-6 py-3">Position</th>
                      <th className="px-6 py-3">Token</th>
                      <th className="px-6 py-3">Slot Time</th>
                      <th className="px-6 py-3">Est. Wait (Approx.)</th>
                      <th className="px-6 py-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {queue.waitingList.map((tok) => {
                      const isMine = myTokenInQueue?._id === tok._id;
                      return (
                        <tr
                          key={tok._id}
                          className={isMine ? 'bg-indigo-50/70' : 'hover:bg-slate-50/60'}
                        >
                          <td className="px-6 py-3.5 font-semibold text-slate-700">#{tok.position}</td>
                          <td className="px-6 py-3.5">
                            <span className="font-bold text-slate-900">{tok.tokenNumber}</span>
                            {isMine && (
                              <span className="ml-2 rounded-full bg-indigo-600 px-2 py-0.5 text-[10px] font-bold text-white">
                                YOU
                              </span>
                            )}
                          </td>
                          <td className="px-6 py-3.5 text-slate-600">
                            {tok.appointmentTime ? formatTime12h(tok.appointmentTime) : '—'}
                          </td>
                          <td className="px-6 py-3.5 font-medium text-amber-700">
                            ~{tok.estimatedMinutes} min
                          </td>
                          <td className="px-6 py-3.5">
                            <StatusBadge status={tok.status} />
                          </td>
                        </tr>
                      );
                    })}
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

export default LiveQueuePage;
