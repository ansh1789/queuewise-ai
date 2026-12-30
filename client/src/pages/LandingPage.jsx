import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CalendarClock,
  Radio,
  Sparkles,
  BellRing,
  ShieldCheck,
  BarChart3,
  Clock,
  CheckCircle2,
  Building2,
  Users,
  Zap,
} from 'lucide-react';
import PublicNavbar from '../components/common/PublicNavbar';
import Footer from '../components/common/Footer';

const HOW_IT_WORKS = [
  {
    step: '01',
    title: 'Choose a Service & Slot',
    desc: 'Browse active services across clinics, banks, government desks, or campuses and pick an available time slot.',
    icon: CalendarClock,
  },
  {
    step: '02',
    title: 'Get a Digital Token',
    desc: 'Receive an atomic, collision-free queue token (like QW-001) stored safely in MongoDB the moment you confirm.',
    icon: Zap,
  },
  {
    step: '03',
    title: 'Track Live via Socket.IO',
    desc: 'Watch the currently serving token, queue position, and backend-calculated wait estimate update without refreshing.',
    icon: Radio,
  },
  {
    step: '04',
    title: 'Arrive Right on Time',
    desc: 'Get instant in-app notifications when your turn approaches so you never waste hours in crowded waiting rooms.',
    icon: BellRing,
  },
];

const FEATURES = [
  {
    title: 'Real-Time Live Queue',
    desc: 'Socket.IO powered rooms deliver instant serving token changes, queue position updates, and staff call alerts.',
    icon: Radio,
    color: 'bg-indigo-50 text-indigo-600',
  },
  {
    title: 'Deterministic Wait Estimates',
    desc: 'Wait times are calculated on the backend from live queue length, remaining service time, and historical durations.',
    icon: Clock,
    color: 'bg-purple-50 text-purple-600',
  },
  {
    title: 'Role-Based Dashboards',
    desc: 'Dedicated workspaces for Customers, Staff queue operators, and Administrators with strict JWT RBAC.',
    icon: ShieldCheck,
    color: 'bg-emerald-50 text-emerald-600',
  },
  {
    title: 'Admin Analytics & Charts',
    desc: 'Track daily trends, peak-hour volume, service-wise load, and completion vs cancellation metrics with Recharts.',
    icon: BarChart3,
    color: 'bg-sky-50 text-sky-600',
  },
  {
    title: 'Atomic Token Generation',
    desc: 'Concurrency-safe MongoDB counters prevent duplicate tokens and guarantee only one active serving token per queue.',
    icon: CheckCircle2,
    color: 'bg-amber-50 text-amber-600',
  },
  {
    title: 'Multi-Sector Ready',
    desc: 'Configure custom operating hours, slot durations, daily capacities, and staff assignments for any organization.',
    icon: Building2,
    color: 'bg-rose-50 text-rose-600',
  },
];

const LandingPage = () => {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <PublicNavbar />

      {/* Hero Section */}
      <section className="relative overflow-hidden bg-white border-b border-slate-200/70">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-indigo-100/70 via-purple-50/40 to-transparent pointer-events-none" />
        <div className="relative mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
          <div className="grid gap-12 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50 px-3.5 py-1 text-xs font-semibold text-indigo-700">
                <Sparkles className="h-3.5 w-3.5" />
                QueueWise AI — Smart Queue & Appointment Platform
              </div>
              <h1 className="mt-5 text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl lg:text-6xl leading-[1.1]">
                Skip the Waiting.{' '}
                <span className="bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">
                  Manage Your Time Smarter.
                </span>
              </h1>
              <p className="mt-5 max-w-2xl text-lg text-slate-600 leading-relaxed">
                Book appointments online, receive an instant digital queue token, track the live serving queue in real time, and get intelligent guidance from our Gemini-powered AI assistant.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link to="/register" className="btn-primary px-6 py-3 text-base">
                  Book Appointment
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link to="/services" className="btn-secondary px-6 py-3 text-base">
                  Browse Services
                </Link>
              </div>
              <div className="mt-8 flex flex-wrap items-center gap-6 text-sm text-slate-500">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  Live Socket.IO updates
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  Zero double-booking
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  Google Gemini AI
                </span>
              </div>
            </div>

            {/* Product Preview Card */}
            <div className="lg:col-span-5">
              <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xl shadow-indigo-950/5">
                <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Live Queue Preview</p>
                    <p className="text-base font-bold text-slate-900">General Consultation</p>
                  </div>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    Live
                  </span>
                </div>

                <div className="mt-5 grid grid-cols-2 gap-3">
                  <div className="rounded-2xl bg-gradient-to-br from-indigo-600 to-purple-600 p-4 text-white">
                    <p className="text-xs text-indigo-100">Now Serving</p>
                    <p className="mt-1 text-3xl font-extrabold tracking-tight">QW-004</p>
                    <p className="mt-2 text-xs text-indigo-100">Room 101</p>
                  </div>
                  <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                    <p className="text-xs font-medium text-slate-500">Your Token</p>
                    <p className="mt-1 text-3xl font-extrabold tracking-tight text-slate-900">QW-007</p>
                    <p className="mt-2 text-xs font-semibold text-amber-600">2 ahead • ~28 min</p>
                  </div>
                </div>

                <div className="mt-4 space-y-2.5">
                  <div className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 px-3.5 py-2.5 text-sm">
                    <span className="font-semibold text-slate-700">QW-005</span>
                    <span className="text-xs font-medium text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full">Position #1</span>
                  </div>
                  <div className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 px-3.5 py-2.5 text-sm">
                    <span className="font-semibold text-slate-700">QW-006</span>
                    <span className="text-xs font-medium text-slate-600 bg-white border border-slate-200 px-2 py-0.5 rounded-full">Position #2</span>
                  </div>
                </div>

                <div className="mt-4 flex items-start gap-2.5 rounded-xl bg-purple-50 border border-purple-100 p-3">
                  <Sparkles className="h-4 w-4 text-purple-600 shrink-0 mt-0.5" />
                  <p className="text-xs text-purple-900 leading-relaxed">
                    <span className="font-semibold">AI Tip:</span> Mid-afternoon slots between 2:00 PM – 4:00 PM typically have lower queue volume for this service.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto">
          <p className="text-xs font-bold uppercase tracking-wider text-indigo-600">How It Works</p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
            From booking to counter in four effortless steps
          </h2>
        </div>

        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {HOW_IT_WORKS.map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.step} className="card p-6 relative hover:shadow-soft transition">
                <span className="text-xs font-bold text-indigo-600 bg-indigo-50 px-2.5 py-1 rounded-full">
                  Step {item.step}
                </span>
                <div className="mt-4 flex h-11 w-11 items-center justify-center rounded-xl bg-slate-900 text-white">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 text-base font-bold text-slate-900">{item.title}</h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">{item.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Key Features */}
      <section className="bg-white border-y border-slate-200/70">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto">
            <p className="text-xs font-bold uppercase tracking-wider text-indigo-600">Key Capabilities</p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
              Engineered for real service operations
            </h2>
            <p className="mt-3 text-slate-600">
              Built on a modular MERN stack with atomic queue state, role-based access control, and real-time event streaming.
            </p>
          </div>

          <div className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((feat) => {
              const Icon = feat.icon;
              return (
                <div key={feat.title} className="rounded-2xl border border-slate-200/80 bg-slate-50/50 p-6 transition hover:bg-white hover:shadow-soft">
                  <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${feat.color}`}>
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-base font-bold text-slate-900">{feat.title}</h3>
                  <p className="mt-2 text-sm text-slate-600 leading-relaxed">{feat.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* AI Section */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-900 via-indigo-800 to-purple-900 p-8 sm:p-12 text-white shadow-xl">
          <div className="grid gap-10 lg:grid-cols-2 lg:items-center">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-indigo-100">
                <Sparkles className="h-3.5 w-3.5" />
                Powered by Google Gemini API
              </div>
              <h2 className="mt-4 text-3xl font-bold tracking-tight sm:text-4xl">
                Meaningful AI that works alongside real queue data
              </h2>
              <p className="mt-4 text-indigo-100 leading-relaxed">
                QueueWise AI never guesses wait times or invents fake slots. Our backend computes exact queue metrics and passes only verified, privacy-safe context to Gemini for natural explanations and operational insights.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link to="/register" className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-2.5 text-sm font-semibold text-indigo-900 hover:bg-indigo-50 transition">
                  Try QueueWise AI
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>

            <div className="grid gap-4">
              {[
                {
                  title: 'QueueWise AI Appointment Assistant',
                  desc: 'Answers questions about your personal tokens, statuses, rescheduling rules, and available services.',
                },
                {
                  title: 'Smart Slot Suggestions',
                  desc: 'Recommends the least-busy verified appointment slot from live database availability before you confirm.',
                },
                {
                  title: 'Admin Queue Insights',
                  desc: 'Summarizes anonymized peak hours, delay bottlenecks, and actionable staffing recommendations.',
                },
              ].map((item) => (
                <div key={item.title} className="rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-sm">
                  <h3 className="font-semibold text-white">{item.title}</h3>
                  <p className="mt-1 text-sm text-indigo-100">{item.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Benefits / Sectors */}
      <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8">
        <div className="card p-8 sm:p-10">
          <div className="grid gap-8 lg:grid-cols-3">
            <div>
              <Users className="h-8 w-8 text-indigo-600" />
              <h3 className="mt-3 text-lg font-bold text-slate-900">Built for Everyone</h3>
              <p className="mt-2 text-sm text-slate-600">
                Customers save time, staff run calm and structured counters, and administrators gain visibility across every service.
              </p>
            </div>
            <div className="lg:col-span-2 grid grid-cols-2 sm:grid-cols-3 gap-3">
              {['Hospitals & Clinics', 'Banks & Finance', 'Government Offices', 'College Admin Desks', 'Customer Support', 'Service Centers'].map((sector) => (
                <div key={sector} className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-sm font-medium text-slate-700">
                  <Building2 className="h-4 w-4 text-indigo-500 shrink-0" />
                  {sector}
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
};

export default LandingPage;
