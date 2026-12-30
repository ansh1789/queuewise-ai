import { Shield, Layers, Radio, Sparkles, Database, Clock } from 'lucide-react';
import PublicNavbar from '../components/common/PublicNavbar';
import Footer from '../components/common/Footer';

const ARCH_ITEMS = [
  {
    icon: Layers,
    title: 'Modular Three-Tier Architecture',
    desc: 'React + Vite presentation tier, Express REST API & service layer, and MongoDB Atlas / local persistence tier with strict separation of concerns.',
  },
  {
    icon: Database,
    title: 'Concurrency-Safe Queue Engine',
    desc: 'Atomic MongoDB QueueCounter increments guarantee unique tokens (QW-001, QW-002), while partial unique indexes prevent duplicate bookings and multiple active serving tokens.',
  },
  {
    icon: Radio,
    title: 'Authenticated Real-Time Rooms',
    desc: 'Socket.IO broadcasts live queue state instantly across service rooms with zero customer PII exposure on public channels and full staff detail on authorized rooms.',
  },
  {
    icon: Clock,
    title: 'Backend Waiting-Time Engine',
    desc: 'Calculates approximate wait times using remaining serving duration, queue length, and blended historical completion times — never hallucinated by an LLM.',
  },
  {
    icon: Sparkles,
    title: 'Grounded Google Gemini AI',
    desc: 'Powers personalized appointment Q&A, verified slot suggestions, and anonymized admin insights. Core operations keep working even if Gemini is unavailable.',
  },
  {
    icon: Shield,
    title: 'Security-First Design',
    desc: 'bcryptjs password hashing, httpOnly JWT cookies, role-based access control, Helmet security headers, rate limiting, and server-side input validation.',
  },
];

const AboutPage = () => (
  <div className="min-h-screen flex flex-col bg-slate-50">
    <PublicNavbar />

    <main className="flex-1 mx-auto w-full max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="text-center max-w-2xl mx-auto">
        <p className="text-xs font-bold uppercase tracking-wider text-indigo-600">About QueueWise AI</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
          Eliminating physical waiting lines with real-time engineering and AI
        </h1>
        <p className="mt-4 text-slate-600 leading-relaxed">
          QueueWise AI is a full-stack MERN + Google Gemini platform built to help hospitals, clinics, banks, government offices, universities, and support desks deliver transparent, predictable service queues.
        </p>
      </div>

      <div className="mt-12 grid gap-6 md:grid-cols-2">
        {ARCH_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.title} className="card p-6">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                <Icon className="h-5 w-5" />
              </div>
              <h2 className="mt-4 text-base font-bold text-slate-900">{item.title}</h2>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">{item.desc}</p>
            </div>
          );
        })}
      </div>

      <div className="mt-12 card p-8 bg-gradient-to-br from-slate-900 to-indigo-950 text-white border-0">
        <h2 className="text-xl font-bold">Core Technology Stack</h2>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4 text-sm">
          <div>
            <p className="text-xs font-semibold uppercase text-indigo-300">Frontend</p>
            <p className="mt-1 text-slate-200">React 18, Vite, Tailwind CSS, React Router, Axios, Recharts, Lucide React</p>
          </div>
          <div>
            <p className="text-xs font-semibold uppercase text-indigo-300">Backend</p>
            <p className="mt-1 text-slate-200">Node.js, Express, JWT, bcryptjs, express-validator, Helmet, Rate Limit</p>
          </div>
          <div>
            <p className="text-xs font-semibold uppercase text-indigo-300">Data & Realtime</p>
            <p className="mt-1 text-slate-200">MongoDB, Mongoose ODM, Atomic Counters, Socket.IO</p>
          </div>
          <div>
            <p className="text-xs font-semibold uppercase text-indigo-300">AI Engine</p>
            <p className="mt-1 text-slate-200">Google Gemini API via official @google/genai SDK</p>
          </div>
        </div>
      </div>
    </main>

    <Footer />
  </div>
);

export default AboutPage;
