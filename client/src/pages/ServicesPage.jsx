import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, Clock, Users, CalendarPlus, MapPin, Building2 } from 'lucide-react';
import PublicNavbar from '../components/common/PublicNavbar';
import Footer from '../components/common/Footer';
import LoadingSpinner from '../components/common/LoadingSpinner';
import EmptyState from '../components/common/EmptyState';
import api from '../services/api';
import { formatTime12h } from '../utils/formatters';

const ServicesPage = () => {
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');

  useEffect(() => {
    const fetchServices = async () => {
      setLoading(true);
      setError('');
      try {
        const { data } = await api.get('/services');
        setServices(data.data.services || []);
      } catch (err) {
        setError(err.friendlyMessage || 'Failed to load services.');
      } finally {
        setLoading(false);
      }
    };
    fetchServices();
  }, []);

  const categories = ['All', ...new Set(services.map((s) => s.category || 'General'))];

  const filtered = services.filter((s) => {
    const matchesCategory = category === 'All' || s.category === category;
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      s.name.toLowerCase().includes(q) ||
      s.description.toLowerCase().includes(q) ||
      (s.category || '').toLowerCase().includes(q);
    return matchesCategory && matchesSearch;
  });

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <PublicNavbar />

      <main className="flex-1 mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-indigo-600">Available Services</p>
            <h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-900">
              Browse & Book Your Service
            </h1>
            <p className="mt-2 text-slate-600">
              Inspect average durations, operating hours, and daily capacity before booking your digital token.
            </p>
          </div>

          <div className="relative w-full md:w-80">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search services..."
              className="input-field pl-10"
            />
          </div>
        </div>

        {/* Category Filter Chips */}
        <div className="mt-6 flex flex-wrap gap-2">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`rounded-full px-4 py-1.5 text-sm font-medium transition ${
                category === cat
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="mt-8">
          {loading ? (
            <LoadingSpinner label="Loading available services..." />
          ) : error ? (
            <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-700">
              {error}
            </div>
          ) : filtered.length === 0 ? (
            <EmptyState
              icon={Building2}
              title="No matching services found"
              description="Try adjusting your search query or selecting another category."
            />
          ) : (
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {filtered.map((svc) => (
                <div key={svc._id} className="card p-6 flex flex-col justify-between transition hover:shadow-soft">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <span className="inline-flex items-center rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
                        {svc.category || 'General'}
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                        Active
                      </span>
                    </div>
                    <h2 className="mt-3 text-lg font-bold text-slate-900">{svc.name}</h2>
                    <p className="mt-2 text-sm text-slate-600 leading-relaxed">{svc.description}</p>

                    <div className="mt-5 space-y-2 text-xs text-slate-600 border-t border-slate-100 pt-4">
                      <div className="flex items-center justify-between">
                        <span className="inline-flex items-center gap-1.5 text-slate-500">
                          <Clock className="h-3.5 w-3.5" /> Avg. Duration
                        </span>
                        <span className="font-semibold text-slate-800">{svc.averageServiceDuration} min</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="inline-flex items-center gap-1.5 text-slate-500">
                          <Users className="h-3.5 w-3.5" /> Daily Capacity
                        </span>
                        <span className="font-semibold text-slate-800">{svc.dailyCapacity} slots/day</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="inline-flex items-center gap-1.5 text-slate-500">
                          <MapPin className="h-3.5 w-3.5" /> Desk / Counter
                        </span>
                        <span className="font-semibold text-slate-800">{svc.counterLabel || 'Main Desk'}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-slate-500">Operating Hours</span>
                        <span className="font-semibold text-slate-800">
                          {formatTime12h(svc.openingTime)} – {formatTime12h(svc.closingTime)}
                        </span>
                      </div>
                    </div>
                  </div>

                  <Link
                    to={`/book?serviceId=${svc._id}`}
                    className="btn-primary mt-6 w-full"
                  >
                    <CalendarPlus className="h-4 w-4" />
                    Book Appointment
                  </Link>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default ServicesPage;
