import { useEffect, useState, useCallback } from 'react';
import toast from 'react-hot-toast';
import { Plus, Pencil, Power, X, Clock, Users } from 'lucide-react';
import DashboardLayout from '../../components/common/DashboardLayout';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import api from '../../services/api';
import { formatTime12h } from '../../utils/formatters';

const DEFAULT_FORM = {
  name: '',
  category: 'General',
  description: '',
  averageServiceDuration: 15,
  openingTime: '09:00',
  closingTime: '17:00',
  slotDuration: 15,
  slotCapacity: 1,
  dailyCapacity: 30,
  counterLabel: 'Counter 1',
  assignedStaff: [],
  isActive: true,
};

const AdminServicesPage = () => {
  const [services, setServices] = useState([]);
  const [staffList, setStaffList] = useState([]);
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingService, setEditingService] = useState(null);
  const [form, setForm] = useState(DEFAULT_FORM);
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [svcRes, staffRes] = await Promise.all([
        api.get('/services?includeInactive=true'),
        api.get('/admin/staff'),
      ]);
      setServices(svcRes.data.data.services || []);
      setStaffList(staffRes.data.data.staff || []);
    } catch (err) {
      toast.error(err.friendlyMessage || 'Could not load services');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openCreate = () => {
    setEditingService(null);
    setForm(DEFAULT_FORM);
    setModalOpen(true);
  };

  const openEdit = (svc) => {
    setEditingService(svc);
    setForm({
      name: svc.name,
      category: svc.category || 'General',
      description: svc.description,
      averageServiceDuration: svc.averageServiceDuration,
      openingTime: svc.openingTime,
      closingTime: svc.closingTime,
      slotDuration: svc.slotDuration,
      slotCapacity: svc.slotCapacity || 1,
      dailyCapacity: svc.dailyCapacity,
      counterLabel: svc.counterLabel || 'Counter 1',
      assignedStaff: (svc.assignedStaff || []).map((s) => (s._id ? s._id : s)),
      isActive: svc.isActive,
    });
    setModalOpen(true);
  };

  const toggleStaffAssignment = (staffId) => {
    setForm((prev) => ({
      ...prev,
      assignedStaff: prev.assignedStaff.includes(staffId)
        ? prev.assignedStaff.filter((id) => id !== staffId)
        : [...prev.assignedStaff, staffId],
    }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...form,
        averageServiceDuration: Number(form.averageServiceDuration),
        slotDuration: Number(form.slotDuration),
        slotCapacity: Number(form.slotCapacity),
        dailyCapacity: Number(form.dailyCapacity),
      };
      if (editingService) {
        await api.put(`/services/${editingService._id}`, payload);
        toast.success('Service updated.');
      } else {
        await api.post('/services', payload);
        toast.success('Service created.');
      }
      setModalOpen(false);
      await loadData();
    } catch (err) {
      toast.error(err.friendlyMessage || 'Failed to save service');
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (svc) => {
    try {
      await api.put(`/services/${svc._id}`, { isActive: !svc.isActive });
      toast.success(`Service ${svc.isActive ? 'deactivated' : 'activated'}.`);
      await loadData();
    } catch (err) {
      toast.error(err.friendlyMessage || 'Could not update status');
    }
  };

  return (
    <DashboardLayout
      title="Manage Services"
      subtitle="Create, configure, activate/deactivate services and assign staff operators"
      actions={
        <button type="button" onClick={openCreate} className="btn-primary py-2 text-xs">
          <Plus className="h-4 w-4" />
          New Service
        </button>
      }
    >
      {loading ? (
        <LoadingSpinner label="Loading services..." />
      ) : (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {services.map((svc) => (
            <div key={svc._id} className={`card p-5 flex flex-col justify-between ${!svc.isActive ? 'opacity-70 bg-slate-50' : ''}`}>
              <div>
                <div className="flex items-start justify-between gap-2">
                  <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
                    {svc.category}
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                      svc.isActive ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-slate-200 text-slate-600'
                    }`}
                  >
                    {svc.isActive ? 'Active' : 'Inactive'}
                  </span>
                </div>
                <h3 className="mt-3 text-base font-bold text-slate-900">{svc.name}</h3>
                <p className="mt-1 text-xs text-slate-600 line-clamp-2">{svc.description}</p>

                <div className="mt-4 space-y-1.5 text-xs text-slate-600 border-t border-slate-100 pt-3">
                  <div className="flex justify-between">
                    <span className="inline-flex items-center gap-1 text-slate-500"><Clock className="h-3.5 w-3.5" /> Duration / Slot</span>
                    <span className="font-semibold text-slate-800">{svc.averageServiceDuration}m / {svc.slotDuration}m</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="inline-flex items-center gap-1 text-slate-500"><Users className="h-3.5 w-3.5" /> Capacity</span>
                    <span className="font-semibold text-slate-800">{svc.dailyCapacity}/day</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Hours</span>
                    <span className="font-semibold text-slate-800">{formatTime12h(svc.openingTime)} – {formatTime12h(svc.closingTime)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Assigned Staff</span>
                    <span className="font-semibold text-slate-800 truncate max-w-[140px]">
                      {svc.assignedStaff?.length
                        ? svc.assignedStaff.map((s) => s.name?.split(' ')[0]).join(', ')
                        : 'Unassigned'}
                    </span>
                  </div>
                </div>
              </div>

              <div className="mt-5 flex gap-2">
                <button type="button" onClick={() => openEdit(svc)} className="btn-secondary flex-1 py-2 text-xs">
                  <Pencil className="h-3.5 w-3.5" /> Edit
                </button>
                <button
                  type="button"
                  onClick={() => toggleActive(svc)}
                  className={`flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                    svc.isActive
                      ? 'border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100'
                      : 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                  }`}
                >
                  <Power className="h-3.5 w-3.5" />
                  {svc.isActive ? 'Deactivate' : 'Activate'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-sm">
          <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white p-6 shadow-xl border border-slate-200">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-slate-900">
                {editingService ? 'Edit Service' : 'Create New Service'}
              </h3>
              <button type="button" onClick={() => setModalOpen(false)} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="label">Service Name</label>
                  <input
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="label">Category</label>
                  <input
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    className="input-field"
                  />
                </div>
              </div>

              <div>
                <label className="label">Description</label>
                <textarea
                  required
                  rows={2}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="input-field"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="label">Avg Duration (min)</label>
                  <input
                    type="number"
                    min={1}
                    max={240}
                    required
                    value={form.averageServiceDuration}
                    onChange={(e) => setForm({ ...form, averageServiceDuration: e.target.value })}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="label">Slot Interval (min)</label>
                  <input
                    type="number"
                    min={5}
                    max={120}
                    required
                    value={form.slotDuration}
                    onChange={(e) => setForm({ ...form, slotDuration: e.target.value })}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="label">Daily Capacity</label>
                  <input
                    type="number"
                    min={1}
                    max={500}
                    required
                    value={form.dailyCapacity}
                    onChange={(e) => setForm({ ...form, dailyCapacity: e.target.value })}
                    className="input-field"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="label">Opening Time</label>
                  <input
                    type="time"
                    required
                    value={form.openingTime}
                    onChange={(e) => setForm({ ...form, openingTime: e.target.value })}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="label">Closing Time</label>
                  <input
                    type="time"
                    required
                    value={form.closingTime}
                    onChange={(e) => setForm({ ...form, closingTime: e.target.value })}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="label">Counter / Desk Label</label>
                  <input
                    value={form.counterLabel}
                    onChange={(e) => setForm({ ...form, counterLabel: e.target.value })}
                    className="input-field"
                  />
                </div>
              </div>

              <div>
                <label className="label">Assign Staff Members</label>
                <div className="grid gap-2 sm:grid-cols-2">
                  {staffList.map((st) => {
                    const checked = form.assignedStaff.includes(st._id);
                    return (
                      <label
                        key={st._id}
                        className={`flex items-center gap-2.5 rounded-xl border p-2.5 text-sm cursor-pointer transition ${
                          checked ? 'border-indigo-500 bg-indigo-50/50' : 'border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleStaffAssignment(st._id)}
                          className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                        />
                        <div className="min-w-0">
                          <p className="font-semibold text-slate-900 truncate">{st.name}</p>
                          <p className="text-xs text-slate-500 truncate">{st.email}</p>
                        </div>
                      </label>
                    );
                  })}
                  {staffList.length === 0 && (
                    <p className="text-xs text-slate-500">No staff accounts exist yet. Create staff from Manage Staff.</p>
                  )}
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
                <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">
                  Cancel
                </button>
                <button type="submit" disabled={saving} className="btn-primary">
                  {saving ? 'Saving...' : editingService ? 'Save Changes' : 'Create Service'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
};

export default AdminServicesPage;
