import { Link } from 'react-router-dom';
import BrandLogo from './BrandLogo';

const Footer = () => (
  <footer className="border-t border-slate-200 bg-white">
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <BrandLogo to="/" />
          <p className="mt-2 max-w-sm text-xs text-slate-500">
            Smart Queue & Appointment Management powered by real-time Socket.IO updates, deterministic wait-time estimates, and Google Gemini AI.
          </p>
        </div>
        <div className="flex flex-wrap gap-6 text-sm text-slate-600">
          <Link to="/" className="hover:text-indigo-600 transition">Home</Link>
          <Link to="/services" className="hover:text-indigo-600 transition">Services</Link>
          <Link to="/about" className="hover:text-indigo-600 transition">About</Link>
          <Link to="/login" className="hover:text-indigo-600 transition">Sign In</Link>
          <Link to="/register" className="hover:text-indigo-600 transition">Register</Link>
        </div>
      </div>
      <div className="mt-8 border-t border-slate-100 pt-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-400">
        <p>© {new Date().getFullYear()} QueueWise AI. Built with the MERN Stack & Google Gemini.</p>
        <p>Real-time tokens • RBAC security • Smart analytics</p>
      </div>
    </div>
  </footer>
);

export default Footer;
