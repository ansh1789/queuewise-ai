import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { CheckCircle2, Radio, CalendarCheck2, Clock, MapPin, Ticket } from 'lucide-react';
import DashboardLayout from '../../components/common/DashboardLayout';
import StatusBadge from '../../components/common/StatusBadge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import api from '../../services/api';
import { formatDateReadable, formatTime12h } from '../../utils/formatters';

const AppointmentConfirmationPage = () => {
  const { id } = useParams();
  const location = useLocation();
  const [appointment, setAppointment] = useState(location.state?.appointment || null);
  const [estimate, setEstimate] = useState(location.state?.estimate || null);
  const [loading, setLoading] = useState(!location.state?.appointment);
  const [error, setError] = useState('');

  useEffect(() => {
    if (appointment) return;
    const load = async () => {
      try {
        const { data } = await api.get(`/appointments/${id}`);
        setAppointment(data.data.appointment);
        setEstimate(data.data.estimate);
      } catch (err) {
        setError(err.friendlyMessage || 'Appointment confirmation not found.');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id, appointment]);

  return (
    <DashboardLayout
      title="Booking Confirmed"
      subtitle="Your digital queue token has been generated"
    >
      {loading ? (
        <LoadingSpinner label="Loading confirmation..." />
      ) : error || !appointment ? (
        <div className="card p-8 text-center text-rose-600">{error || 'Unable to load booking.'}</div>
      ) : (
        <div className="mx-auto max-w-2xl">
          <div className="card overflow-hidden shadow-soft">
            <div className="bg-gradient-to-br from-emerald-600 to-teal-600 p-8 text-center text-white">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-white/20">
                <CheckCircle2 className="h-8 w-8" />
              </div>
              <h2 className="mt-4 text-2xl font-bold">Appointment Confirmed!</h2>
              <p className="mt-1 text-sm text-emerald-100">
                Show your digital queue token below when your number is called.
              </p>

              <div className="mt-6 inline-flex flex-col items-center rounded-2xl bg-white px-8 py-4 text-slate-900 shadow-lg">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <Ticket className="h-3.5 w-3.5 text-indigo-600" />
                  Digital Queue Token
                </span>
                <span className="mt-1 text-4xl font-extrabold tracking-tight text-indigo-600">
                  {appointment.token?.tokenNumber || '—'}
                </span>
              </div>
            </div>

            <div className="p-6 sm:p-8 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2 text-sm">
                <div className="rounded-xl border border-slate-100 bg-slate-50 p-3.5">
                  <p className="text-xs text-slate-500">Service</p>
                  <p className="mt-0.5 font-semibold text-slate-900">{appointment.service?.name}</p>
                </div>
                <div className="rounded-xl border border-slate-100 bg-slate-50 p-3.5">
                  <p className="text-xs text-slate-500 inline-flex items-center gap-1">
                    <MapPin className="h-3 w-3" /> Counter
                  </p>
                  <p className="mt-0.5 font-semibold text-slate-900">{appointment.service?.counterLabel}</p>
                </div>
                <div className="rounded-xl border border-slate-100 bg-slate-50 p-3.5">
                  <p className="text-xs text-slate-500">Date</p>
                  <p className="mt-0.5 font-semibold text-slate-900">{formatDateReadable(appointment.appointmentDate)}</p>
                </div>
                <div className="rounded-xl border border-slate-100 bg-slate-50 p-3.5">
                  <p className="text-xs text-slate-500">Time Slot</p>
                  <p className="mt-0.5 font-semibold text-slate-900">{formatTime12h(appointment.appointmentTime)}</p>
                </div>
                <div className="rounded-xl border border-slate-100 bg-slate-50 p-3.5">
                  <p className="text-xs text-slate-500">Booking Status</p>
                  <div className="mt-1">
                    <StatusBadge status={appointment.status} />
                  </div>
                </div>
                <div className="rounded-xl border border-slate-100 bg-slate-50 p-3.5">
                  <p className="text-xs text-slate-500 inline-flex items-center gap-1">
                    <Clock className="h-3 w-3" /> Est. Wait (Approx.)
                  </p>
                  <p className="mt-0.5 font-semibold text-amber-700">
                    {estimate ? `~${estimate.estimatedMinutes} min (${estimate.customersAhead} ahead)` : 'Calculated live'}
                  </p>
                </div>
              </div>

              <div className="flex flex-col gap-3 pt-4 sm:flex-row">
                <Link
                  to={`/live-queue?serviceId=${appointment.service?._id}&date=${appointment.appointmentDate}`}
                  className="btn-primary flex-1"
                >
                  <Radio className="h-4 w-4" />
                  Track Live Queue
                </Link>
                <Link to="/my-appointments" className="btn-secondary flex-1">
                  <CalendarCheck2 className="h-4 w-4" />
                  My Appointments
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
};

export default AppointmentConfirmationPage;
