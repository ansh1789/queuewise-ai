export const LoadingSpinner = ({ label = 'Loading...' }) => (
  <div className="flex flex-col items-center justify-center py-12 gap-3 text-slate-500">
    <div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-100 border-t-indigo-600" />
    <p className="text-sm font-medium">{label}</p>
  </div>
);

export const FullPageLoader = () => (
  <div className="flex min-h-screen items-center justify-center bg-slate-50">
    <LoadingSpinner label="Loading QueueWise AI..." />
  </div>
);

export const SkeletonCards = ({ count = 4 }) => (
  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
    {Array.from({ length: count }).map((_, idx) => (
      <div key={idx} className="card p-5 animate-pulse">
        <div className="h-3 w-24 rounded bg-slate-200" />
        <div className="mt-3 h-7 w-16 rounded bg-slate-200" />
        <div className="mt-2 h-3 w-32 rounded bg-slate-100" />
      </div>
    ))}
  </div>
);

export default LoadingSpinner;
