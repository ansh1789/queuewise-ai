import { useEffect, useState } from 'react';
import { Building2, Clock, Users, MapPin } from 'lucide-react';
import DashboardLayout from '../../components/common/DashboardLayout';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import EmptyState from '../../components/common/EmptyState';
import api from '../../services/api';
import { formatTime12h } from '../../utils/formatters';

const StaffServicesPage = () => {
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/services?assigned=me')
      .then((res) => setServices(res.data.data.services || []))
      .finally(() => setLoading(false));
  }, []);

  return (
    <DashboardLayout
      title="Assigned Services"
      subtitle="Operating hours, capacities, and durations for services you operate"
    >
      {loading ? (
        <LoadingSpinner label="Loading service details..." />
      ) : services.length === 0 ? (
        <EmptyState icon={Building2} title="No services assigned" description="An admin must assign services to your staff profile." />
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {services.map((svc) => (
            <div key={svc._id} className="card p-6">
              <div className="flex items-start justify-between">
                <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
                  {svc.category}
                </span>
                <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                  Active
                </span>
              </div>
              <h2 className="mt-3 text-lg font-bold text-slate-900">{svc.name}</h2>
              <p className="mt-1.5 text-sm text-slate-600">{svc.description}</p>
              <div className="mt-5 grid grid-cols-2 gap-3 text-xs text-slate-600 border-t border-slate-100 pt-4">
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="h-4 w-4 text-slate-400" /> {svc.averageServiceDuration} min avg
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-4 w-4 text-slate-400" /> {svc.counterLabel}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Users className="h-4 w-4 text-slate-400" /> {svc.dailyCapacity}/day capacity
                </span>
                <span className="font-semibold text-slate-800">
                  {formatTime12h(svc.openingTime)} – {formatTime12h(svc.closingTime)}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </DashboardLayout>
  );
};

export default StaffServicesPage;
