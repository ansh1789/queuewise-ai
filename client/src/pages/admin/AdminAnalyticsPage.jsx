import { useEffect, useState, useCallback } from 'react';
import toast from 'react-hot-toast';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { Sparkles, TrendingUp, AlertTriangle, Clock, Lightbulb, RefreshCw } from 'lucide-react';
import DashboardLayout from '../../components/common/DashboardLayout';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import api from '../../services/api';
import { formatDateShort, getTodayISO } from '../../utils/formatters';

const AdminAnalyticsPage = () => {
  const [range, setRange] = useState('30d');
  const [startDate, setStartDate] = useState(getTodayISO());
  const [endDate, setEndDate] = useState(getTodayISO());
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);

  const [aiResult, setAiResult] = useState(null);
  const [aiLoading, setAiLoading] = useState(false);

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ range });
      if (range === 'custom') {
        params.set('startDate', startDate);
        params.set('endDate', endDate);
      }
      const { data } = await api.get(`/admin/analytics?${params.toString()}`);
      setAnalytics(data.data);
    } catch (err) {
      toast.error(err.friendlyMessage || 'Could not load analytics');
    } finally {
      setLoading(false);
    }
  }, [range, startDate, endDate]);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  const generateAIInsights = async () => {
    setAiLoading(true);
    try {
      const params = new URLSearchParams({ range });
      if (range === 'custom') {
        params.set('startDate', startDate);
        params.set('endDate', endDate);
      }
      const { data } = await api.get(`/ai/admin-insights?${params.toString()}`);
      setAiResult(data.data);
      toast.success(
        data.data.source === 'gemini'
          ? 'Gemini AI insights generated!'
          : 'Generated analytics insights from database metrics.'
      );
    } catch (err) {
      toast.error(err.friendlyMessage || 'Could not generate AI insights');
    } finally {
      setAiLoading(false);
    }
  };

  const dailyData = (analytics?.dailyTrends || []).map((d) => ({
    ...d,
    shortDate: formatDateShort(d.date),
  }));

  return (
    <DashboardLayout
      title="Analytics & AI Insights"
      subtitle="Historical queue performance powered by MongoDB aggregations and Google Gemini"
      actions={
        <button
          type="button"
          disabled={aiLoading}
          onClick={generateAIInsights}
          className="btn-primary py-2 bg-purple-600 hover:bg-purple-700 text-xs"
        >
          <Sparkles className="h-4 w-4" />
          {aiLoading ? 'Analyzing...' : 'Generate AI Insights'}
        </button>
      }
    >
      {/* Filters */}
      <div className="card p-4 mb-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {[
            { id: 'today', label: 'Today' },
            { id: '7d', label: 'Last 7 days' },
            { id: '30d', label: 'Last 30 days' },
            { id: 'custom', label: 'Custom range' },
          ].map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setRange(opt.id)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                range === opt.id
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        {range === 'custom' && (
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="input-field py-1.5 w-36"
            />
            <span className="text-slate-400">to</span>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="input-field py-1.5 w-36"
            />
            <button type="button" onClick={loadAnalytics} className="btn-secondary py-1.5 px-3 text-xs">
              <RefreshCw className="h-3.5 w-3.5" /> Apply
            </button>
          </div>
        )}
      </div>

      {/* AI Insights Cards */}
      {aiResult && (
        <div className="mb-6 rounded-3xl border border-purple-200 bg-gradient-to-br from-indigo-50 via-purple-50 to-white p-6 shadow-soft">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-purple-600" />
              <h2 className="text-base font-bold text-slate-900">QueueWise AI Operational Insights</h2>
            </div>
            <span className="rounded-full bg-white border border-purple-200 px-3 py-0.5 text-[11px] font-semibold text-purple-700">
              {aiResult.source === 'gemini' ? `Gemini (${aiResult.model})` : 'Database Analytics Fallback'}
            </span>
          </div>

          <p className="text-sm text-slate-700 leading-relaxed mb-4">{aiResult.insights?.summary}</p>
          {aiResult.note && (
            <p className="mb-4 text-xs font-medium text-amber-700 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
              {aiResult.note}
            </p>
          )}

          <div className="grid gap-4 md:grid-cols-3">
            <div className="rounded-2xl bg-white p-4 border border-slate-100">
              <p className="text-xs font-bold uppercase text-indigo-600 inline-flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5" /> Peak Hours
              </p>
              <p className="mt-2 text-xs text-slate-700 leading-relaxed">{aiResult.insights?.peakHoursInsight}</p>
            </div>
            <div className="rounded-2xl bg-white p-4 border border-slate-100">
              <p className="text-xs font-bold uppercase text-amber-600 inline-flex items-center gap-1.5">
                <AlertTriangle className="h-3.5 w-3.5" /> Bottlenecks
              </p>
              <p className="mt-2 text-xs text-slate-700 leading-relaxed">{aiResult.insights?.bottlenecks}</p>
            </div>
            <div className="rounded-2xl bg-white p-4 border border-slate-100">
              <p className="text-xs font-bold uppercase text-emerald-600 inline-flex items-center gap-1.5">
                <TrendingUp className="h-3.5 w-3.5" /> Demand Trends
              </p>
              <p className="mt-2 text-xs text-slate-700 leading-relaxed">{aiResult.insights?.demandTrends}</p>
            </div>
          </div>

          {aiResult.insights?.recommendations?.length > 0 && (
            <div className="mt-4 rounded-2xl bg-white p-4 border border-purple-100">
              <p className="text-xs font-bold uppercase text-purple-700 inline-flex items-center gap-1.5 mb-2">
                <Lightbulb className="h-3.5 w-3.5" /> Recommendations
              </p>
              <ul className="space-y-1.5 text-xs text-slate-700 list-disc list-inside">
                {aiResult.insights.recommendations.map((rec, i) => (
                  <li key={i}>{rec}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {loading ? (
        <LoadingSpinner label="Aggregating database analytics..." />
      ) : !analytics ? (
        <div className="card p-8 text-center text-slate-500">No analytics data available.</div>
      ) : (
        <div className="space-y-6">
          {/* Summary Strip */}
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-5">
            <div className="card p-4">
              <p className="text-xs text-slate-500">Total Bookings</p>
              <p className="mt-1 text-2xl font-bold text-slate-900">{analytics.summary.totalAppointments}</p>
            </div>
            <div className="card p-4">
              <p className="text-xs text-slate-500">Completed</p>
              <p className="mt-1 text-2xl font-bold text-emerald-600">{analytics.summary.completed}</p>
            </div>
            <div className="card p-4">
              <p className="text-xs text-slate-500">Cancelled</p>
              <p className="mt-1 text-2xl font-bold text-rose-600">{analytics.summary.cancelled}</p>
            </div>
            <div className="card p-4">
              <p className="text-xs text-slate-500">Completion Rate</p>
              <p className="mt-1 text-2xl font-bold text-indigo-600">{analytics.summary.completionRate}%</p>
            </div>
            <div className="card p-4">
              <p className="text-xs text-slate-500">Cancellation Rate</p>
              <p className="mt-1 text-2xl font-bold text-amber-600">{analytics.summary.cancellationRate}%</p>
            </div>
          </div>

          {/* Charts Grid */}
          <div className="grid gap-6 lg:grid-cols-2">
            {/* 1. Daily Appointment Trends */}
            <div className="card p-6">
              <h3 className="text-sm font-bold text-slate-900 mb-4">Daily Appointment Trends</h3>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={dailyData}>
                    <defs>
                      <linearGradient id="colorTotal" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.25} />
                        <stop offset="95%" stopColor="#4f46e5" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="shortDate" tick={{ fontSize: 11 }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                    <Area type="monotone" dataKey="total" name="Total" stroke="#4f46e5" fill="url(#colorTotal)" strokeWidth={2} />
                    <Area type="monotone" dataKey="completed" name="Completed" stroke="#10b981" fill="none" strokeWidth={2} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* 2. Service-wise Distribution */}
            <div className="card p-6">
              <h3 className="text-sm font-bold text-slate-900 mb-4">Service-wise Appointment Distribution</h3>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={analytics.serviceDistribution} layout="vertical" margin={{ left: 20 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11 }} />
                    <YAxis type="category" dataKey="serviceName" width={125} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                    <Bar dataKey="completed" name="Completed" stackId="a" fill="#10b981" radius={[0, 0, 0, 0]} />
                    <Bar dataKey="cancelled" name="Cancelled" stackId="a" fill="#ef4444" />
                    <Bar dataKey="skipped" name="Skipped" stackId="a" fill="#f59e0b" radius={[0, 6, 6, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* 3. Average Service Duration by Service */}
            <div className="card p-6">
              <h3 className="text-sm font-bold text-slate-900 mb-4">Avg. Actual vs Configured Duration (min)</h3>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={analytics.averageWaitByService}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="serviceName" tick={{ fontSize: 10 }} interval={0} angle={-12} textAnchor="end" height={50} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                    <Bar dataKey="avgServiceMinutes" name="Actual Avg (min)" fill="#7c3aed" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="configuredMinutes" name="Configured (min)" fill="#cbd5e1" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* 4. Peak-Hour Queue Analysis */}
            <div className="card p-6">
              <h3 className="text-sm font-bold text-slate-900 mb-4">Peak-Hour Queue Analysis</h3>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={analytics.peakHours}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="count" name="Bookings" fill="#4f46e5" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* 5. Status Breakdown Pie */}
          <div className="card p-6">
            <h3 className="text-sm font-bold text-slate-900 mb-4">Completed vs Cancelled Breakdown</h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={analytics.statusComparison.filter((s) => s.value > 0)}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={90}
                    paddingAngle={4}
                    label
                  >
                    {analytics.statusComparison
                      .filter((s) => s.value > 0)
                      .map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                  </Pie>
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
};

export default AdminAnalyticsPage;
