import { useEffect, useState } from 'react';
import { ClipboardList, Search } from 'lucide-react';
import DashboardLayout from '../../components/common/DashboardLayout';
import StatusBadge from '../../components/common/StatusBadge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import EmptyState from '../../components/common/EmptyState';
import api from '../../services/api';
import { getTodayISO, formatTime12h, formatDateReadable } from '../../utils/formatters';

const StaffAppointmentsPage = () => {
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [date, setDate] = useState(getTodayISO());
  const [search, setSearch] = useState('');

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const { data } = await api.get(`/appointments?date=${date}`);
        setAppointments(data.data.appointments || []);
      } catch {
        setAppointments([]);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [date]);

  const filtered = appointments.filter((a) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      a.customer?.name?.toLowerCase().includes(q) ||
      a.token?.tokenNumber?.toLowerCase().includes(q) ||
      a.service?.name?.toLowerCase().includes(q)
    );
  });

  return (
    <DashboardLayout
      title="Today's Appointments"
      subtitle={`Viewing appointments scheduled for ${formatDateReadable(date)}`}
    >
      <div className="card p-4 mb-6 flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="flex-1 relative">
          <label className="label">Search</label>
          <Search className="absolute left-3.5 bottom-3 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by customer, token, or service..."
            className="input-field pl-10"
          />
        </div>
        <div className="sm:w-52">
          <label className="label">Date</label>
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="input-field" />
        </div>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading appointments..." />
      ) : filtered.length === 0 ? (
        <EmptyState icon={ClipboardList} title="No appointments found" description="No bookings exist for your assigned services on this date." />
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3">Token</th>
                  <th className="px-5 py-3">Customer</th>
                  <th className="px-5 py-3">Service</th>
                  <th className="px-5 py-3">Time</th>
                  <th className="px-5 py-3">Notes</th>
                  <th className="px-5 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((appt) => (
                  <tr key={appt._id} className="hover:bg-slate-50/50">
                    <td className="px-5 py-3.5 font-extrabold text-indigo-600">{appt.token?.tokenNumber || '—'}</td>
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-slate-900">{appt.customer?.name}</p>
                      <p className="text-xs text-slate-500">{appt.customer?.phone}</p>
                    </td>
                    <td className="px-5 py-3.5 text-slate-700">{appt.service?.name}</td>
                    <td className="px-5 py-3.5 text-slate-700">{formatTime12h(appt.appointmentTime)}</td>
                    <td className="px-5 py-3.5 text-xs text-slate-500 max-w-xs truncate">{appt.notes || '—'}</td>
                    <td className="px-5 py-3.5"><StatusBadge status={appt.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
};

export default StaffAppointmentsPage;
