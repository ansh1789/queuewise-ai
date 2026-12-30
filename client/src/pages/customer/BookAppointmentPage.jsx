import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  CheckCircle2,
  Clock,
  CalendarDays,
  Sparkles,
  ArrowLeft,
  ArrowRight,
  MapPin,
  Users,
} from 'lucide-react';
import DashboardLayout from '../../components/common/DashboardLayout';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import api from '../../services/api';
import { formatTime12h, formatDateReadable, getTodayISO } from '../../utils/formatters';

const STEPS = [
  'Select Service',
  'Select Date',
  'Select Time Slot',
  'Review Details',
];

const BookAppointmentPage = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const preselectedServiceId = searchParams.get('serviceId') || '';

  const [step, setStep] = useState(preselectedServiceId ? 2 : 1);
  const [services, setServices] = useState([]);
  const [loadingServices, setLoadingServices] = useState(true);

  const [selectedServiceId, setSelectedServiceId] = useState(preselectedServiceId);
  const [selectedDate, setSelectedDate] = useState(getTodayISO());
  const [slotsData, setSlotsData] = useState(null);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [selectedTime, setSelectedTime] = useState('');
  const [notes, setNotes] = useState('');

  const [aiSuggestion, setAiSuggestion] = useState(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiPreference, setAiPreference] = useState('');

  const [submitting, setSubmitting] = useState(false);

  const selectedService = services.find((s) => s._id === selectedServiceId) || null;

  useEffect(() => {
    const loadServices = async () => {
      try {
        const { data } = await api.get('/services');
        const list = data.data.services || [];
        setServices(list);
        if (preselectedServiceId && !list.some((s) => s._id === preselectedServiceId)) {
          setStep(1);
          setSelectedServiceId('');
        }
      } catch (err) {
        toast.error(err.friendlyMessage || 'Could not load services');
      } finally {
        setLoadingServices(false);
      }
    };
    loadServices();
  }, [preselectedServiceId]);

  useEffect(() => {
    if (!selectedServiceId || !selectedDate) return;
    const loadSlots = async () => {
      setLoadingSlots(true);
      setSelectedTime('');
      setAiSuggestion(null);
      try {
        const { data } = await api.get(`/services/${selectedServiceId}/slots?date=${selectedDate}`);
        setSlotsData(data.data);
      } catch (err) {
        toast.error(err.friendlyMessage || 'Failed to load slots');
      } finally {
        setLoadingSlots(false);
      }
    };
    loadSlots();
  }, [selectedServiceId, selectedDate]);

  const requestAISuggestion = async () => {
    if (!selectedServiceId || !selectedDate) return;
    setAiLoading(true);
    try {
      const { data } = await api.post('/ai/suggest-slot', {
        serviceId: selectedServiceId,
        date: selectedDate,
        preference: aiPreference,
      });
      setAiSuggestion(data.data);
    } catch (err) {
      toast.error(err.friendlyMessage || 'Could not generate slot suggestion');
    } finally {
      setAiLoading(false);
    }
  };

  const handleConfirmBooking = async () => {
    if (!selectedServiceId || !selectedDate || !selectedTime) return;
    setSubmitting(true);
    try {
      const { data } = await api.post('/appointments', {
        serviceId: selectedServiceId,
        appointmentDate: selectedDate,
        appointmentTime: selectedTime,
        notes,
      });
      toast.success(data.message || 'Appointment booked!');
      navigate(`/appointments/${data.data.appointment._id}/confirmation`, {
        state: { appointment: data.data.appointment, estimate: data.data.estimate },
      });
    } catch (err) {
      toast.error(err.friendlyMessage || 'Booking failed. Please try another slot.');
    } finally {
      setSubmitting(false);
    }
  };

  const availableSlotCount = slotsData?.slots?.filter((s) => s.available).length || 0;

  return (
    <DashboardLayout
      title="Book an Appointment"
      subtitle="Reserve your preferred slot and receive an instant digital queue token"
    >
      {/* Stepper */}
      <div className="mb-6 card p-4">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {STEPS.map((label, idx) => {
            const num = idx + 1;
            const active = step === num;
            const done = step > num;
            return (
              <button
                key={label}
                type="button"
                onClick={() => {
                  if (num < step) setStep(num);
                }}
                className={`flex items-center gap-2.5 rounded-xl px-3 py-2 text-left transition ${
                  active
                    ? 'bg-indigo-50 text-indigo-700'
                    : done
                      ? 'text-emerald-700 hover:bg-slate-50'
                      : 'text-slate-400'
                }`}
              >
                <span
                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                    active
                      ? 'bg-indigo-600 text-white'
                      : done
                        ? 'bg-emerald-600 text-white'
                        : 'bg-slate-200 text-slate-600'
                  }`}
                >
                  {done ? <CheckCircle2 className="h-3.5 w-3.5" /> : num}
                </span>
                <span className="text-xs font-semibold truncate">{label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Step 1: Select Service */}
      {step === 1 && (
        <div className="card p-6">
          <h2 className="text-lg font-bold text-slate-900">Step 1: Choose a service</h2>
          <p className="mt-1 text-sm text-slate-500">Select the service department you need to visit.</p>
          {loadingServices ? (
            <LoadingSpinner label="Loading services..." />
          ) : (
            <div className="mt-5 grid gap-4 md:grid-cols-2">
              {services.map((svc) => {
                const selected = svc._id === selectedServiceId;
                return (
                  <button
                    key={svc._id}
                    type="button"
                    onClick={() => setSelectedServiceId(svc._id)}
                    className={`rounded-2xl border p-5 text-left transition ${
                      selected
                        ? 'border-indigo-600 bg-indigo-50/50 ring-2 ring-indigo-600/20'
                        : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600">
                        {svc.category}
                      </span>
                      {selected && <CheckCircle2 className="h-5 w-5 text-indigo-600" />}
                    </div>
                    <h3 className="mt-2.5 text-base font-bold text-slate-900">{svc.name}</h3>
                    <p className="mt-1 text-xs text-slate-600 line-clamp-2">{svc.description}</p>
                    <div className="mt-4 flex flex-wrap gap-4 text-xs text-slate-500">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5" /> ~{svc.averageServiceDuration} min
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5" /> {svc.counterLabel}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Users className="h-3.5 w-3.5" /> {svc.dailyCapacity}/day
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          <div className="mt-6 flex justify-end">
            <button
              type="button"
              disabled={!selectedServiceId}
              onClick={() => setStep(2)}
              className="btn-primary"
            >
              Continue to Date
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Step 2: Select Date */}
      {step === 2 && (
        <div className="card p-6">
          <h2 className="text-lg font-bold text-slate-900">Step 2: Choose appointment date</h2>
          <p className="mt-1 text-sm text-slate-500">
            Selected service: <span className="font-semibold text-slate-800">{selectedService?.name}</span>
          </p>

          <div className="mt-6 max-w-sm">
            <label htmlFor="appointmentDate" className="label">Preferred Date</label>
            <div className="relative">
              <CalendarDays className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                id="appointmentDate"
                type="date"
                min={getTodayISO()}
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="input-field pl-10"
              />
            </div>
            {slotsData && (
              <p className="mt-3 text-xs text-slate-500">
                Daily capacity: <span className="font-semibold text-slate-800">{slotsData.dailyRemaining}</span> of{' '}
                {slotsData.dailyCapacity} slots remaining • {availableSlotCount} open times
              </p>
            )}
          </div>

          <div className="mt-6 flex items-center justify-between">
            <button type="button" onClick={() => setStep(1)} className="btn-secondary">
              <ArrowLeft className="h-4 w-4" />
              Back
            </button>
            <button
              type="button"
              disabled={!selectedDate}
              onClick={() => setStep(3)}
              className="btn-primary"
            >
              Choose Time Slot
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Step 3: Select Time Slot + Smart AI Suggestion */}
      {step === 3 && (
        <div className="space-y-5">
          {/* AI Slot Suggestion Panel */}
          <div className="card p-5 bg-gradient-to-r from-indigo-50/70 to-purple-50/70 border-indigo-100">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-purple-600 text-white">
                  <Sparkles className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Smart AI Slot Suggestion</h3>
                  <p className="text-xs text-slate-600">
                    Let QueueWise AI recommend the least-busy verified available slot on {formatDateReadable(selectedDate)}.
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <input
                  type="text"
                  value={aiPreference}
                  onChange={(e) => setAiPreference(e.target.value)}
                  placeholder="Optional: e.g. afternoon"
                  className="input-field py-2 text-xs w-44 bg-white"
                />
                <button
                  type="button"
                  disabled={aiLoading || loadingSlots || availableSlotCount === 0}
                  onClick={requestAISuggestion}
                  className="btn-primary py-2 text-xs bg-purple-600 hover:bg-purple-700"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  {aiLoading ? 'Analyzing...' : 'Suggest Best Slot'}
                </button>
              </div>
            </div>

            {aiSuggestion && (
              <div className="mt-4 rounded-xl border border-purple-200 bg-white p-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-purple-600">
                      {aiSuggestion.source === 'gemini' ? 'Gemini AI Recommendation' : 'Queue Data Recommendation'}
                    </p>
                    <p className="mt-1 text-sm text-slate-700">{aiSuggestion.reasoning}</p>
                    {aiSuggestion.alternativeSlots?.length > 0 && (
                      <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                        <span>Alternatives:</span>
                        {aiSuggestion.alternativeSlots.map((alt) => (
                          <button
                            key={alt.time}
                            type="button"
                            onClick={() => setSelectedTime(alt.time)}
                            className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-0.5 font-medium text-slate-700 hover:border-indigo-400 hover:text-indigo-700"
                          >
                            {alt.label}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                  {aiSuggestion.recommendedSlot && (
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedTime(aiSuggestion.recommendedSlot);
                        toast.success(`Selected ${aiSuggestion.recommendedLabel}`);
                      }}
                      className="btn-primary shrink-0 py-2 text-xs"
                    >
                      Use {aiSuggestion.recommendedLabel}
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>

          <div className="card p-6">
            <h2 className="text-lg font-bold text-slate-900">Step 3: Pick an available time slot</h2>
            <p className="mt-1 text-sm text-slate-500">
              {selectedService?.name} • {formatDateReadable(selectedDate)}
            </p>

            {loadingSlots ? (
              <LoadingSpinner label="Checking real-time slot availability..." />
            ) : !slotsData || availableSlotCount === 0 ? (
              <div className="mt-5 rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-800">
                No available slots left on {formatDateReadable(selectedDate)}. Please go back and select a different date.
              </div>
            ) : (
              <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-4 md:grid-cols-6">
                {slotsData.slots.map((slot) => {
                  const selected = selectedTime === slot.time;
                  const isRecommended = aiSuggestion?.recommendedSlot === slot.time;
                  return (
                    <button
                      key={slot.time}
                      type="button"
                      disabled={!slot.available}
                      onClick={() => setSelectedTime(slot.time)}
                      className={`relative rounded-xl border px-3 py-2.5 text-center text-sm font-semibold transition ${
                        !slot.available
                          ? 'border-slate-100 bg-slate-100 text-slate-400 cursor-not-allowed line-through'
                          : selected
                            ? 'border-indigo-600 bg-indigo-600 text-white shadow-sm'
                            : isRecommended
                              ? 'border-purple-400 bg-purple-50 text-purple-800 hover:bg-purple-100'
                              : 'border-slate-200 bg-white text-slate-700 hover:border-indigo-400 hover:bg-indigo-50/50'
                      }`}
                    >
                      {slot.label}
                      {isRecommended && !selected && (
                        <span className="block text-[10px] font-medium text-purple-600">AI Pick</span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}

            <div className="mt-6 flex items-center justify-between">
              <button type="button" onClick={() => setStep(2)} className="btn-secondary">
                <ArrowLeft className="h-4 w-4" />
                Back
              </button>
              <button
                type="button"
                disabled={!selectedTime}
                onClick={() => setStep(4)}
                className="btn-primary"
              >
                Review & Confirm
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Step 4: Review & Confirm */}
      {step === 4 && (
        <div className="card p-6 max-w-2xl">
          <h2 className="text-lg font-bold text-slate-900">Step 4: Confirm appointment details</h2>
          <p className="mt-1 text-sm text-slate-500">
            Review your selection below. A unique digital queue token will be issued immediately upon booking.
          </p>

          <div className="mt-5 rounded-2xl border border-slate-200 bg-slate-50 p-5 space-y-3 text-sm">
            <div className="flex justify-between">
              <span className="text-slate-500">Service</span>
              <span className="font-semibold text-slate-900">{selectedService?.name}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Counter / Location</span>
              <span className="font-semibold text-slate-900">{selectedService?.counterLabel}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Date</span>
              <span className="font-semibold text-slate-900">{formatDateReadable(selectedDate)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Time Slot</span>
              <span className="font-semibold text-indigo-700">{formatTime12h(selectedTime)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Avg. Service Duration</span>
              <span className="font-semibold text-slate-900">~{selectedService?.averageServiceDuration} min</span>
            </div>
          </div>

          <div className="mt-5">
            <label htmlFor="notes" className="label">Optional Notes for Staff</label>
            <textarea
              id="notes"
              rows={3}
              maxLength={300}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Briefly mention the purpose of your visit (optional)"
              className="input-field"
            />
          </div>

          <div className="mt-6 flex items-center justify-between">
            <button type="button" onClick={() => setStep(3)} className="btn-secondary">
              <ArrowLeft className="h-4 w-4" />
              Back
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={handleConfirmBooking}
              className="btn-primary px-6"
            >
              <CheckCircle2 className="h-4 w-4" />
              {submitting ? 'Booking & Generating Token...' : 'Confirm & Get Token'}
            </button>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
};

export default BookAppointmentPage;
