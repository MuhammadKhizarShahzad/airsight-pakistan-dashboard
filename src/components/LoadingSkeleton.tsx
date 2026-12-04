import { AlertTriangle, RefreshCw } from 'lucide-react';

export function DashboardSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading air quality data">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {[0, 1, 2].map((idx) => (
          <div
            key={idx}
            className="rounded-xl bg-[#0D1A2E] border border-slate-800/80 p-6 space-y-5"
          >
            <div className="flex items-center justify-between">
              <div className="h-5 w-28 rounded bg-slate-800/80" />
              <div className="h-4 w-20 rounded bg-slate-800/70" />
            </div>
            <div className="h-10 w-24 rounded bg-slate-800/80" />
            <div className="grid grid-cols-3 gap-3 pt-4 border-t border-slate-800/70">
              <div className="h-10 rounded bg-slate-800/60" />
              <div className="h-10 rounded bg-slate-800/60" />
              <div className="h-10 rounded bg-slate-800/60" />
            </div>
          </div>
        ))}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="rounded-xl bg-[#0D1A2E] border border-slate-800/80 p-6 h-80" />
        <div className="rounded-xl bg-[#0D1A2E] border border-slate-800/80 p-6 h-80" />
      </div>
    </div>
  );
}

interface ErrorStateProps {
  message: string;
  onRetry: () => void;
}

export function DataErrorState({ message, onRetry }: ErrorStateProps) {
  return (
    <div className="rounded-xl bg-[#0D1A2E] border border-red-900/60 p-8 max-w-2xl">
      <div className="flex items-start gap-4">
        <AlertTriangle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" aria-hidden="true" />
        <div className="space-y-3">
          <h2 className="text-lg font-semibold text-slate-100">
            Unable to retrieve live Open-Meteo data
          </h2>
          <p className="text-sm text-slate-300 leading-relaxed">{message}</p>
          <p className="text-xs text-slate-400">
            AirSight Pakistan does not substitute simulated or random measurements when upstream atmospheric services are unreachable.
          </p>
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg bg-teal-600 text-white hover:bg-teal-500 transition-colors cursor-pointer whitespace-nowrap"
          >
            <RefreshCw className="w-4 h-4" aria-hidden="true" />
            Retry API Fetch
          </button>
        </div>
      </div>
    </div>
  );
}
