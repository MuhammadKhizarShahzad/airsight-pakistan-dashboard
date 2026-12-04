import type { AirQualityBundle } from '../types/airQuality';
import { formatTimestampPKT } from '../utils/aqi';

interface DataAttributionBarProps {
  bundle: AirQualityBundle;
  dataTypeLabel: string;
}

export function DataAttributionBar({ bundle, dataTypeLabel }: DataAttributionBarProps) {
  return (
    <div className="border-t border-slate-800/80 pt-4 mt-8 flex flex-col gap-1.5 text-xs text-slate-400">
      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
        <span className="text-slate-300 font-medium">{dataTypeLabel}</span>
        <span aria-hidden="true" className="text-slate-600">·</span>
        <span>Scale: {bundle.aqiScale}</span>
        <span aria-hidden="true" className="text-slate-600">·</span>
        <span className="font-mono tabular-nums">
          Last updated: {formatTimestampPKT(bundle.fetchedAt)}
        </span>
        <span aria-hidden="true" className="text-slate-600">·</span>
        <span>{bundle.cached ? 'Served from server cache (15-min TTL)' : 'Freshly retrieved from Open-Meteo'}</span>
      </div>
      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-slate-500">
        <span>Air Quality: {bundle.sources.airQuality.name}</span>
        <span aria-hidden="true">/</span>
        <span>Weather: {bundle.sources.weather.name}</span>
      </div>
      {bundle.staleFallback && (
        <p className="text-amber-400">
          Upstream Open-Meteo API was temporarily unreachable; displaying the most recent cached snapshot.
        </p>
      )}
    </div>
  );
}
