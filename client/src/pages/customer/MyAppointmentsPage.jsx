import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { CalendarCheck2, CalendarPlus, Radio, RefreshCw, XCircle, X } from 'lucide-react';
import DashboardLayout from '../../components/common/DashboardLayout';
import StatusBadge from '../../components/common/StatusBadge';
import EmptyState from '../../components/common/EmptyState';
import ConfirmModal from '../../components/common/ConfirmModal';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import api from '../../services/api';
import { formatDateReadable, formatTime12h, getTodayISO } from '../../utils/formatters';

const MyAppointmentsPage = () => {
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('ALL');

  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelling, setCancelling] = useState(false);

  const [rescheduleTarget, setRescheduleTarget] = useState(null);
  const [newDate, setNewDate] = useState(getTodayISO());
  const [newTime, setNewTime] = useState('');
  const [rescheduleSlots, setRescheduleSlots] = useState([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [rescheduling, setRescheduling] = useState(false);

  const loadAppointments = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/appointments/my');
      setAppointments(data.data.appointments || []);
    } catch (err) {
      toast.error(err.friendlyMessage || 'Could not load appointments');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAppointments();
  }, [loadAppointments]);

  useEffect(() => {
    if (!rescheduleTarget || !newDate) return;
    const loadSlots = async () => {
      setLoadingSlots(true);
      setNewTime('');
      try {
        const { data } = await api.get(
          `/services/${rescheduleTarget.service._id}/slots?date=${newDate}`
        );
        setRescheduleSlots(data.data.slots || []);
      } catch (err) {
        toast.error(err.friendlyMessage || 'Could not load slots');
      } finally {
        setLoadingSlots(false);
      }
    };
    loadSlots();
  }, [rescheduleTarget, newDate]);

  const handleCancel = async () => {
    if (!cancelTarget) return;
    setCancelling(true);
    try {
      await api.put(`/appointments/${cancelTarget._id}/cancel`);
      toast.success('Appointment cancelled.');
      setCancelTarget(null);
      await loadAppointments();
    } catch (err) {
      toast.error(err.friendlyMessage || 'Failed to cancel appointment');
    } finally {
      setCancelling(false);
    }
  };

  const openReschedule = (appt) => {
    setRescheduleTarget(appt);
    setNewDate(appt.appointmentDate >= getTodayISO() ? appt.appointmentDate : getTodayISO());
    setNewTime('');
  };

  const handleReschedule = async () => {
    if (!rescheduleTarget || !newDate || !newTime) return;
    setRescheduling(true);
    try {
      const { data } = await api.put(`/appointments/${rescheduleTarget._id}/reschedule`, {
        appointmentDate: newDate,
        appointmentTime: newTime,
      });
      toast.success(data.message || 'Appointment rescheduled!');
      setRescheduleTarget(null);
      await loadAppointments();
    } catch (err) {
      toast.error(err.friendlyMessage || 'Rescheduling failed');
    } finally {
      setRescheduling(false);
    }
  };

  const filtered =
    statusFilter === 'ALL'
      ? appointments
      : appointments.filter((a) => a.status === statusFilter);

  return (
    <DashboardLayout
      title="My Appointments"
      subtitle="View your booking history, reschedule, cancel, or jump into the live queue"
      actions={
        <Link to="/book" className="btn-primary py-2">
          <CalendarPlus className="h-4 w-4" />
          <span className="hidden sm:inline">New Booking</span>
        </Link>
      }
    >
      <div className="mb-5 flex flex-wrap gap-2">
        {['ALL', 'CONFIRMED', 'IN_PROGRESS', 'COMPLETED', 'SKIPPED', 'CANCELLED'].map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setStatusFilter(st)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
              statusFilter === st
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            {st === 'ALL' ? 'All' : st.replace('_', ' ')}
          </button>
        ))}
      </div>

      {loading ? (
        <LoadingSpinner label="Loading your appointments..." />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={CalendarCheck2}
          title="No appointments found"
          description="Try switching filters or book a new appointment to get your digital token."
          action={<Link to="/book" className="btn-primary">Book Appointment</Link>}
        />
      ) : (
        <div className="space-y-4">
          {filtered.map((appt) => {
            const eligible = appt.status === 'CONFIRMED';
            return (
              <div key={appt._id} className="card p-5 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="rounded-lg bg-indigo-50 px-2.5 py-1 text-sm font-extrabold text-indigo-700">
                      {appt.token?.tokenNumber || '—'}
                    </span>
                    <h3 className="text-base font-bold text-slate-900">{appt.service?.name}</h3>
                    <StatusBadge status={appt.status} />
                  </div>
                  <p className="text-sm text-slate-600">
                    {formatDateReadable(appt.appointmentDate)} at {formatTime12h(appt.appointmentTime)} •{' '}
                    {appt.service?.counterLabel}
                  </p>
                  {appt.estimate && ['WAITING', 'SERVING'].includes(appt.token?.status) && (
                    <p className="text-xs font-medium text-amber-700">
                      {appt.token.status === 'SERVING'
                        ? 'Your token is currently being served!'
                        : `Queue position #${appt.estimate.queuePosition} (${appt.estimate.customersAhead} ahead) • Approx. ~${appt.estimate.estimatedMinutes} min wait`}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {['CONFIRMED', 'IN_PROGRESS'].includes(appt.status) && (
                    <Link
                      to={`/live-queue?serviceId=${appt.service?._id}&date=${appt.appointmentDate}`}
                      className="btn-secondary py-2 text-xs"
                    >
                      <Radio className="h-3.5 w-3.5 text-indigo-600" />
                      Track Live
                    </Link>
                  )}
                  {eligible && (
                    <>
                      <button
                        type="button"
                        onClick={() => openReschedule(appt)}
                        className="btn-secondary py-2 text-xs"
                      >
                        <RefreshCw className="h-3.5 w-3.5" />
                        Reschedule
                      </button>
                      <button
                        type="button"
                        onClick={() => setCancelTarget(appt)}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 transition"
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        Cancel
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <ConfirmModal
        open={Boolean(cancelTarget)}
        title="Cancel Appointment?"
        message={`Are you sure you want to cancel your ${cancelTarget?.service?.name} appointment (Token ${cancelTarget?.token?.tokenNumber}) on ${formatDateReadable(cancelTarget?.appointmentDate)}? This releases your slot and removes your token from the queue.`}
        confirmLabel="Yes, Cancel Appointment"
        variant="danger"
        loading={cancelling}
        onConfirm={handleCancel}
        onCancel={() => setCancelTarget(null)}
      />

      {/* Reschedule Modal */}
      {rescheduleTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl border border-slate-200">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-lg font-bold text-slate-900">Reschedule Appointment</h3>
                <p className="text-xs text-slate-500 mt-0.5">{rescheduleTarget.service?.name}</p>
              </div>
              <button
                type="button"
                onClick={() => setRescheduleTarget(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4">
              <label className="label">New Date</label>
              <input
                type="date"
                min={getTodayISO()}
                value={newDate}
                onChange={(e) => setNewDate(e.target.value)}
                className="input-field"
              />
            </div>

            <div className="mt-4">
              <label className="label">Available Time Slots</label>
              {loadingSlots ? (
                <LoadingSpinner label="Checking slots..." />
              ) : (
                <div className="grid max-h-52 grid-cols-3 gap-2 overflow-y-auto pr-1 sm:grid-cols-4">
                  {rescheduleSlots.map((slot) => (
                    <button
                      key={slot.time}
                      type="button"
                      disabled={!slot.available}
                      onClick={() => setNewTime(slot.time)}
                      className={`rounded-xl border px-2 py-2 text-xs font-semibold transition ${
                        !slot.available
                          ? 'bg-slate-100 text-slate-400 border-slate-100 cursor-not-allowed line-through'
                          : newTime === slot.time
                            ? 'bg-indigo-600 text-white border-indigo-600'
                            : 'bg-white text-slate-700 border-slate-200 hover:border-indigo-400'
                      }`}
                    >
                      {slot.label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="mt-6 flex justify-end gap-3">
              <button type="button" onClick={() => setRescheduleTarget(null)} className="btn-secondary">
                Close
              </button>
              <button
                type="button"
                disabled={!newTime || rescheduling}
                onClick={handleReschedule}
                className="btn-primary"
              >
                {rescheduling ? 'Saving...' : 'Confirm Reschedule'}
              </button>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
};

export default MyAppointmentsPage;
