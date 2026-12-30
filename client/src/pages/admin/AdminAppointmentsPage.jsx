import { useEffect, useState } from 'react';
import { Search, ClipboardList } from 'lucide-react';
import DashboardLayout from '../../components/common/DashboardLayout';
import StatusBadge from '../../components/common/StatusBadge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import EmptyState from '../../components/common/EmptyState';
import api from '../../services/api';
import { formatDateReadable, formatTime12h } from '../../utils/formatters';

const AdminAppointmentsPage = () => {
  const [appointments, setAppointments] = useState([]);
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [serviceId, setServiceId] = useState('');
  const [status, setStatus] = useState('ALL');
  const [date, setDate] = useState('');
  const [search, setSearch] = useState('');

  useEffect(() => {
    api.get('/services?includeInactive=true').then((r) => setServices(r.data.data.services || []));
  }, []);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const params = new URLSearchParams();
        if (serviceId) params.set('serviceId', serviceId);
        if (status !== 'ALL') params.set('status', status);
        if (date) params.set('date', date);
        params.set('limit', '150');
        const { data } = await api.get(`/appointments?${params.toString()}`);
        setAppointments(data.data.appointments || []);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [serviceId, status, date]);

  const filtered = appointments.filter((a) => {
    const q = search.trim().toLowerCase();
    return (
      !q ||
      a.customer?.name?.toLowerCase().includes(q) ||
      a.customer?.email?.toLowerCase().includes(q) ||
      a.token?.tokenNumber?.toLowerCase().includes(q) ||
      a.service?.name?.toLowerCase().includes(q)
    );
  });

  return (
    <DashboardLayout
      title="Appointment Management"
      subtitle="Search and filter appointments across all services and dates"
    >
      <div className="card p-4 mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="relative">
          <label className="label">Search</label>
          <Search className="absolute left-3.5 bottom-3 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Token or customer..."
            className="input-field pl-10"
          />
        </div>
        <div>
          <label className="label">Service</label>
          <select value={serviceId} onChange={(e) => setServiceId(e.target.value)} className="input-field">
            <option value="">All Services</option>
            {services.map((s) => (
              <option key={s._id} value={s._id}>{s.name}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="label">Status</label>
          <select value={status} onChange={(e) => setStatus(e.target.value)} className="input-field">
            {['ALL', 'CONFIRMED', 'IN_PROGRESS', 'COMPLETED', 'SKIPPED', 'CANCELLED'].map((st) => (
              <option key={st} value={st}>{st}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="label">Date (optional)</label>
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="input-field" />
        </div>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading appointments..." />
      ) : filtered.length === 0 ? (
        <EmptyState icon={ClipboardList} title="No appointments match" description="Adjust your filters to see appointments." />
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3">Token</th>
                  <th className="px-5 py-3">Customer</th>
                  <th className="px-5 py-3">Service</th>
                  <th className="px-5 py-3">Date & Time</th>
                  <th className="px-5 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((a) => (
                  <tr key={a._id} className="hover:bg-slate-50/50">
                    <td className="px-5 py-3.5 font-extrabold text-indigo-600">{a.token?.tokenNumber || '—'}</td>
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-slate-900">{a.customer?.name}</p>
                      <p className="text-xs text-slate-500">{a.customer?.email}</p>
                    </td>
                    <td className="px-5 py-3.5 text-slate-700">{a.service?.name}</td>
                    <td className="px-5 py-3.5 text-slate-600 text-xs">
                      {formatDateReadable(a.appointmentDate)} • {formatTime12h(a.appointmentTime)}
                    </td>
                    <td className="px-5 py-3.5"><StatusBadge status={a.status} /></td>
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

export default AdminAppointmentsPage;
