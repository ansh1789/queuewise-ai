import { Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';

const BrandLogo = ({ to = '/', compact = false }) => (
  <Link to={to} className="inline-flex items-center gap-2.5 group focus:outline-none">
    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-purple-600 text-white shadow-sm transition group-hover:scale-105">
      <Sparkles className="h-5 w-5" />
    </div>
    {!compact && (
      <div className="leading-tight">
        <span className="text-base font-bold tracking-tight text-slate-900">
          QueueWise <span className="text-indigo-600">AI</span>
        </span>
      </div>
    )}
  </Link>
);

export default BrandLogo;
