import { useMemo } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { AirQualityBundle, CityId } from '../types/airQuality';
import {
  computeUsAqiBreakdown,
  formatCompassDirection,
  formatInteger,
  formatMetric,
  formatShortTime,
  getUsAqiCategory,
} from '../utils/aqi';
import { DataAttributionBar } from './DataAttributionBar';

interface MonitoringViewProps {
  bundle: AirQualityBundle;
  selectedCityId: CityId;
  onSelectCity: (cityId: CityId) => void;
}

const WHO_GUIDELINES = {
  pm25: 15, // WHO 2021 24-hour mean guideline (µg/m³)
  pm10: 45, // WHO 2021 24-hour mean guideline (µg/m³)
  no2: 25,  // WHO 2021 24-hour mean guideline (µg/m³)
};

export function MonitoringView({
  bundle,
  selectedCityId,
  onSelectCity,
}: MonitoringViewProps) {
  const dataset =
    bundle.cities.find((c) => c.city.id === selectedCityId) ?? bundle.cities[0];

  const aqiCat = getUsAqiCategory(dataset.current.usAqi);
  const aqiBreakdown = useMemo(() => computeUsAqiBreakdown(dataset), [dataset]);

  const hourlyChartData = useMemo(() => {
    return dataset.recent24h.map((pt) => ({
      label: formatShortTime(pt.time),
      pm25: pt.pm25,
      pm10: pt.pm10,
      no2: pt.no2,
      usAqi: pt.usAqi,
    }));
  }, [dataset.recent24h]);

  const guidelineComparisonData = useMemo(() => {
    return [
      {
        pollutant: 'PM2.5',
        current: dataset.current.pm25,
        who24h: WHO_GUIDELINES.pm25,
      },
      {
        pollutant: 'PM10',
        current: dataset.current.pm10,
        who24h: WHO_GUIDELINES.pm10,
      },
      {
        pollutant: 'NO₂',
        current: dataset.current.no2,
        who24h: WHO_GUIDELINES.no2,
      },
    ];
  }, [dataset.current.no2, dataset.current.pm10, dataset.current.pm25]);

  const fineToCoarseRatio = useMemo(() => {
    const { pm25, pm10 } = dataset.current;
    if (pm25 === null || pm10 === null || pm10 <= 0) return null;
    return pm25 / pm10;
  }, [dataset.current]);

  return (
    <div className="space-y-8">
      {/* Header & City Selector */}
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-semibold text-slate-50 tracking-tight">
            City-Level Air Quality Monitoring
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            Select a study city to inspect current particulate matter, nitrogen dioxide, and meteorological conditions.
          </p>
        </div>

        <div
          className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#0C182B] border border-slate-800/80 self-start md:self-auto"
          role="tablist"
          aria-label="Select study city"
        >
          {bundle.cities.map((c) => {
            const active = c.city.id === dataset.city.id;
            return (
              <button
                key={c.city.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onSelectCity(c.city.id)}
                className={`px-4 py-2 text-sm font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-teal-600 text-white'
                    : 'text-slate-400 hover:text-slate-100'
                }`}
              >
                {c.city.name}
              </button>
            );
          })}
        </div>
      </section>

      {/* Primary City Status & AQI Summary */}
      <section className="rounded-xl bg-[#0C182B] border border-slate-800/80 p-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 space-y-3">
            <div className="text-xs text-slate-400">
              {dataset.city.province}, Pakistan · {dataset.city.latitude.toFixed(4)}°N, {dataset.city.longitude.toFixed(4)}°E · Elev. {dataset.city.elevationM} m
            </div>
            <h3 className="text-2xl font-semibold text-slate-50">{dataset.city.name}</h3>
            <p className="text-sm text-slate-400 leading-relaxed">{dataset.city.profile}</p>
            <div className="pt-2 space-y-1 text-xs text-slate-500 font-mono tabular-nums">
              <div>
                Air Quality timestamp: {dataset.current.time ? `${dataset.current.time.replace('T', ' ')} PKT` : 'N/A'}
              </div>
              {dataset.current.weatherTime && dataset.current.weatherTime !== dataset.current.time && (
                <div>
                  Weather timestamp: {dataset.current.weatherTime.replace('T', ' ')} PKT
                </div>
              )}
              {dataset.modelGrid.airQualityLat !== null && dataset.modelGrid.airQualityLon !== null && (
                <div>
                  CAMS grid center: {dataset.modelGrid.airQualityLat.toFixed(2)}°N, {dataset.modelGrid.airQualityLon.toFixed(2)}°E
                </div>
              )}
            </div>
          </div>

          <div className="lg:col-span-7 lg:border-l lg:border-slate-800/80 lg:pl-6 space-y-4">
            <div className="flex flex-wrap items-baseline justify-between gap-4">
              <div>
                <div className="text-xs text-slate-400">Current Overall Air Quality Index ({bundle.aqiScale})</div>
                <div className="mt-1 flex items-baseline gap-3">
                  <span
                    className="text-5xl font-bold font-mono tabular-nums tracking-tight"
                    style={{ color: aqiCat.color }}
                  >
                    {formatInteger(dataset.current.usAqi)}
                  </span>
                  <span className={`text-base font-semibold ${aqiCat.textClass}`}>
                    {aqiCat.label}
                  </span>
                </div>
              </div>
              <div className="text-right font-mono text-xs text-slate-400">
                <div>Dominant Pollutant: <span className="text-slate-100">{aqiBreakdown.dominantPollutant ?? 'N/A'}</span></div>
                <div className="mt-1">
                  PM2.5/PM10 Ratio: {fineToCoarseRatio !== null ? fineToCoarseRatio.toFixed(2) : 'N/A'}
                </div>
              </div>
            </div>

            {/* Sub-Index Verification Strip (Dimensionless US AQI vs. Mass Concentration) */}
            <div className="grid grid-cols-3 gap-3 pt-3 border-t border-slate-800/70">
              <div>
                <div className="text-[11px] text-slate-400">PM2.5 Sub-AQI (24h)</div>
                <div className="mt-0.5 text-base font-semibold font-mono tabular-nums text-slate-100">
                  {formatInteger(dataset.current.usAqiPm25 ?? aqiBreakdown.calculatedPm25Aqi)}
                </div>
                <div className="text-[11px] font-mono text-slate-500">
                  EPA 24h calc: {formatInteger(aqiBreakdown.calculatedPm25Aqi)}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-400">PM10 Sub-AQI (24h)</div>
                <div className="mt-0.5 text-base font-semibold font-mono tabular-nums text-slate-100">
                  {formatInteger(dataset.current.usAqiPm10 ?? aqiBreakdown.calculatedPm10Aqi)}
                </div>
                <div className="text-[11px] font-mono text-slate-500">
                  EPA 24h calc: {formatInteger(aqiBreakdown.calculatedPm10Aqi)}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-400">NO₂ Sub-AQI (1h)</div>
                <div className="mt-0.5 text-base font-semibold font-mono tabular-nums text-slate-100">
                  {formatInteger(dataset.current.usAqiNo2 ?? aqiBreakdown.calculatedNo2Aqi)}
                </div>
                <div className="text-[11px] font-mono text-slate-500">
                  EPA 1h calc: {formatInteger(aqiBreakdown.calculatedNo2Aqi)}
                </div>
              </div>
            </div>

            <p className="text-sm text-slate-300 leading-relaxed pt-3 border-t border-slate-800/70">
              {aqiCat.advisory}
            </p>
          </div>
        </div>
      </section>

      {/* Pollutants & Meteorology Metrics Grid */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Core Pollutants */}
        <div className="rounded-xl bg-[#0C182B] border border-slate-800/80 p-6">
          <h3 className="text-base font-semibold text-slate-100">Pollutant Concentrations</h3>
          <p className="text-xs text-slate-400 mt-1">
            Assimilated surface concentrations from Open-Meteo CAMS Global Atmospheric Composition API.
          </p>

          <div className="mt-5 grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-5">
            <div className="pt-3 border-t border-slate-800/70">
              <div className="text-xs text-slate-400">PM2.5 (Fine)</div>
              <div className="mt-1 text-2xl font-semibold font-mono tabular-nums text-slate-50">
                {formatMetric(dataset.current.pm25)}
              </div>
              <div className="text-xs font-mono text-slate-500">µg/m³</div>
            </div>

            <div className="pt-3 border-t border-slate-800/70">
              <div className="text-xs text-slate-400">PM10 (Coarse)</div>
              <div className="mt-1 text-2xl font-semibold font-mono tabular-nums text-slate-50">
                {formatMetric(dataset.current.pm10)}
              </div>
              <div className="text-xs font-mono text-slate-500">µg/m³</div>
            </div>

            <div className="pt-3 border-t border-slate-800/70">
              <div className="text-xs text-slate-400">Nitrogen Dioxide (NO₂)</div>
              <div className="mt-1 text-2xl font-semibold font-mono tabular-nums text-slate-50">
                {formatMetric(dataset.current.no2)}
              </div>
              <div className="text-xs font-mono text-slate-500">µg/m³</div>
            </div>

            <div className="pt-3 border-t border-slate-800/70">
              <div className="text-xs text-slate-400">Ozone (O₃)</div>
              <div className="mt-1 text-xl font-semibold font-mono tabular-nums text-slate-200">
                {formatMetric(dataset.current.ozone)}
              </div>
              <div className="text-xs font-mono text-slate-500">µg/m³</div>
            </div>

            <div className="pt-3 border-t border-slate-800/70">
              <div className="text-xs text-slate-400">Sulfur Dioxide (SO₂)</div>
              <div className="mt-1 text-xl font-semibold font-mono tabular-nums text-slate-200">
                {formatMetric(dataset.current.so2)}
              </div>
              <div className="text-xs font-mono text-slate-500">µg/m³</div>
            </div>

            <div className="pt-3 border-t border-slate-800/70">
              <div className="text-xs text-slate-400">Carbon Monoxide (CO)</div>
              <div className="mt-1 text-xl font-semibold font-mono tabular-nums text-slate-200">
                {formatInteger(dataset.current.co)}
              </div>
              <div className="text-xs font-mono text-slate-500">µg/m³</div>
            </div>
          </div>
        </div>

        {/* Meteorology */}
        <div className="rounded-xl bg-[#0C182B] border border-slate-800/80 p-6">
          <h3 className="text-base font-semibold text-slate-100">Meteorological Parameters</h3>
          <p className="text-xs text-slate-400 mt-1">
            Surface weather conditions influencing pollutant dispersion, boundary-layer trapping, and chemistry.
          </p>

          <div className="mt-5 grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-5">
            <div className="pt-3 border-t border-slate-800/70">
              <div className="text-xs text-slate-400">Temperature (2m)</div>
              <div className="mt-1 text-2xl font-semibold font-mono tabular-nums text-slate-50">
                {formatMetric(dataset.current.temperature)}
              </div>
              <div className="text-xs font-mono text-slate-500">°C</div>
            </div>

            <div className="pt-3 border-t border-slate-800/70">
              <div className="text-xs text-slate-400">Relative Humidity</div>
              <div className="mt-1 text-2xl font-semibold font-mono tabular-nums text-slate-50">
                {formatInteger(dataset.current.humidity)}
              </div>
              <div className="text-xs font-mono text-slate-500">%</div>
            </div>

            <div className="pt-3 border-t border-slate-800/70">
              <div className="text-xs text-slate-400">Wind Speed (10m)</div>
              <div className="mt-1 text-2xl font-semibold font-mono tabular-nums text-slate-50">
                {formatMetric(dataset.current.windSpeed)}
              </div>
              <div className="text-xs font-mono text-slate-500">km/h</div>
            </div>

            <div className="pt-3 border-t border-slate-800/70 col-span-2 sm:col-span-2">
              <div className="text-xs text-slate-400">Wind Direction (10m)</div>
              <div className="mt-1 text-xl font-semibold font-mono tabular-nums text-slate-200">
                {formatCompassDirection(dataset.current.windDirection)}
              </div>
              <div className="text-xs text-slate-500">Meteorological bearing (direction wind blows from)</div>
            </div>

            <div className="pt-3 border-t border-slate-800/70">
              <div className="text-xs text-slate-400">Surface Pressure</div>
              <div className="mt-1 text-xl font-semibold font-mono tabular-nums text-slate-200">
                {formatMetric(dataset.current.surfacePressure, 0)}
              </div>
              <div className="text-xs font-mono text-slate-500">hPa</div>
            </div>
          </div>
        </div>
      </section>

      {/* Pollutant Comparison Charts */}
      <section className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <div className="rounded-xl bg-[#0C182B] border border-slate-800/80 p-6">
          <div className="mb-5">
            <h3 className="text-base font-semibold text-slate-100">
              {dataset.city.name} — 24-Hour Pollutant Profile
            </h3>
            <p className="text-xs text-slate-400 mt-1">
              Hourly concentrations of PM2.5, PM10, and NO₂ (µg/m³) over the past 24 hours.
            </p>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={hourlyChartData} margin={{ top: 8, right: 12, left: 0, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                <XAxis dataKey="label" stroke="#94A3B8" fontSize={11} minTickGap={24} />
                <YAxis stroke="#94A3B8" fontSize={12} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0B1628',
                    borderColor: '#1E3250',
                    borderRadius: '8px',
                    fontSize: '12px',
                    color: '#E2E8F0',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }} />
                <Line type="monotone" dataKey="pm25" name="PM2.5 (µg/m³)" stroke="#F97316" strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="pm10" name="PM10 (µg/m³)" stroke="#38BDF8" strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="no2" name="NO₂ (µg/m³)" stroke="#EAB308" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl bg-[#0C182B] border border-slate-800/80 p-6">
          <div className="mb-5">
            <h3 className="text-base font-semibold text-slate-100">
              Current Levels vs. WHO 2021 24-Hour Guidelines
            </h3>
            <p className="text-xs text-slate-400 mt-1">
              Reference comparison against World Health Organization 24-hour guideline limits (PM2.5: 15, PM10: 45, NO₂: 25 µg/m³).
            </p>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={guidelineComparisonData} margin={{ top: 8, right: 12, left: 0, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                <XAxis dataKey="pollutant" stroke="#94A3B8" fontSize={12} />
                <YAxis stroke="#94A3B8" fontSize={12} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0B1628',
                    borderColor: '#1E3250',
                    borderRadius: '8px',
                    fontSize: '12px',
                    color: '#E2E8F0',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }} />
                <Bar dataKey="current" name={`${dataset.city.name} Current (µg/m³)`} fill="#14B8A6" radius={[4, 4, 0, 0]} />
                <Bar dataKey="who24h" name="WHO 24h Guideline (µg/m³)" fill="#475569" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      <DataAttributionBar
        bundle={bundle}
        dataTypeLabel={`City Monitoring Snapshot — ${dataset.city.name} (Assimilated Atmospheric Model Data)`}
      />
    </div>
  );
}
