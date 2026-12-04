import { useMemo, useState } from 'react';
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
import { ArrowRight } from 'lucide-react';
import type { AirQualityBundle, CityId } from '../types/airQuality';
import {
  CITY_CHART_COLORS,
  formatInteger,
  formatMetric,
  formatShortTime,
  formatTimestampPKT,
  getUsAqiCategory,
} from '../utils/aqi';
import { DataAttributionBar } from './DataAttributionBar';

interface OverviewViewProps {
  bundle: AirQualityBundle;
  onSelectCityMonitoring: (cityId: CityId) => void;
}

type TrendMetric = 'pm25' | 'pm10' | 'no2' | 'usAqi';

const TREND_METRIC_META: Record<TrendMetric, { label: string; unit: string }> = {
  pm25: { label: 'PM2.5', unit: 'µg/m³' },
  pm10: { label: 'PM10', unit: 'µg/m³' },
  no2: { label: 'NO₂', unit: 'µg/m³' },
  usAqi: { label: 'US AQI', unit: 'index' },
};

export function OverviewView({ bundle, onSelectCityMonitoring }: OverviewViewProps) {
  const [trendMetric, setTrendMetric] = useState<TrendMetric>('pm25');
  const [comparisonMode, setComparisonMode] = useState<'concentrations' | 'aqi'>('concentrations');

  const rankedByAqi = useMemo(() => {
    return bundle.cities
      .filter((c) => c.current.usAqi !== null)
      .slice()
      .sort((a, b) => (b.current.usAqi ?? -1) - (a.current.usAqi ?? -1));
  }, [bundle.cities]);

  const mostPolluted = rankedByAqi[0] ?? null;
  const leastPolluted = rankedByAqi.length > 0 ? rankedByAqi[rankedByAqi.length - 1] : null;

  const regionalPm25Mean = useMemo(() => {
    const vals = bundle.cities
      .map((c) => c.current.pm25)
      .filter((v): v is number => v !== null && Number.isFinite(v));
    if (vals.length === 0) return null;
    return vals.reduce((acc, v) => acc + v, 0) / vals.length;
  }, [bundle.cities]);

  const comparisonBarData = useMemo(() => {
    return bundle.cities.map((c) => ({
      city: c.city.name,
      usAqi: c.current.usAqi,
      usAqiPm25: c.current.usAqiPm25,
      usAqiPm10: c.current.usAqiPm10,
      usAqiNo2: c.current.usAqiNo2,
      pm25: c.current.pm25,
      pm10: c.current.pm10,
      no2: c.current.no2,
    }));
  }, [bundle.cities]);

  const recent24hSeries = useMemo(() => {
    const lahore = bundle.cities.find((c) => c.city.id === 'lahore');
    const gujranwala = bundle.cities.find((c) => c.city.id === 'gujranwala');
    const faisalabad = bundle.cities.find((c) => c.city.id === 'faisalabad');

    const baseTimeline = lahore?.recent24h ?? gujranwala?.recent24h ?? faisalabad?.recent24h ?? [];
    const gujMap = new Map((gujranwala?.recent24h ?? []).map((p) => [p.time, p]));
    const faiMap = new Map((faisalabad?.recent24h ?? []).map((p) => [p.time, p]));
    const lahMap = new Map((lahore?.recent24h ?? []).map((p) => [p.time, p]));

    return baseTimeline.map((pt) => ({
      time: pt.time,
      label: formatShortTime(pt.time),
      lahore: lahMap.get(pt.time)?.[trendMetric] ?? null,
      gujranwala: gujMap.get(pt.time)?.[trendMetric] ?? null,
      faisalabad: faiMap.get(pt.time)?.[trendMetric] ?? null,
    }));
  }, [bundle.cities, trendMetric]);

  return (
    <div className="space-y-8">
      {/* Intro & Regional Summary Row */}
      <section aria-labelledby="overview-heading" className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <h2 id="overview-heading" className="text-2xl font-semibold text-slate-50 tracking-tight">
              Punjab Air Quality Snapshot
            </h2>
            <p className="mt-1 text-sm text-slate-400">
              Current assimilated atmospheric concentrations and surface meteorology across Lahore, Gujranwala, and Faisalabad.
            </p>
          </div>
          <div className="text-xs text-slate-400 font-mono tabular-nums whitespace-nowrap">
            Updated {formatTimestampPKT(bundle.fetchedAt)}
          </div>
        </div>

        {/* Regional Highlights Bar */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-xl bg-[#0C182B] border border-slate-800/80 p-5">
            <div className="text-xs text-slate-400">Most Polluted City</div>
            {mostPolluted ? (
              <div className="mt-2 flex items-baseline justify-between gap-2">
                <span className="text-xl font-semibold text-slate-50">{mostPolluted.city.name}</span>
                <span
                  className={`font-mono tabular-nums text-sm font-semibold ${
                    getUsAqiCategory(mostPolluted.current.usAqi).textClass
                  }`}
                >
                  AQI {formatInteger(mostPolluted.current.usAqi)}
                </span>
              </div>
            ) : (
              <div className="mt-2 text-xl font-mono text-slate-500">N/A</div>
            )}
            <div className="mt-1.5 text-xs text-slate-500 font-mono tabular-nums">
              {mostPolluted
                ? `PM2.5 ${formatMetric(mostPolluted.current.pm25)} µg/m³ · ${getUsAqiCategory(mostPolluted.current.usAqi).shortLabel}`
                : 'No current AQI data'}
            </div>
          </div>

          <div className="rounded-xl bg-[#0C182B] border border-slate-800/80 p-5">
            <div className="text-xs text-slate-400">Least Polluted City</div>
            {leastPolluted ? (
              <div className="mt-2 flex items-baseline justify-between gap-2">
                <span className="text-xl font-semibold text-slate-50">{leastPolluted.city.name}</span>
                <span
                  className={`font-mono tabular-nums text-sm font-semibold ${
                    getUsAqiCategory(leastPolluted.current.usAqi).textClass
                  }`}
                >
                  AQI {formatInteger(leastPolluted.current.usAqi)}
                </span>
              </div>
            ) : (
              <div className="mt-2 text-xl font-mono text-slate-500">N/A</div>
            )}
            <div className="mt-1.5 text-xs text-slate-500 font-mono tabular-nums">
              {leastPolluted
                ? `PM2.5 ${formatMetric(leastPolluted.current.pm25)} µg/m³ · ${getUsAqiCategory(leastPolluted.current.usAqi).shortLabel}`
                : 'No current AQI data'}
            </div>
          </div>

          <div className="rounded-xl bg-[#0C182B] border border-slate-800/80 p-5">
            <div className="text-xs text-slate-400">3-City Mean PM2.5</div>
            <div className="mt-2 flex items-baseline gap-1.5">
              <span className="text-xl font-semibold font-mono tabular-nums text-slate-50">
                {formatMetric(regionalPm25Mean)}
              </span>
              <span className="text-xs font-mono text-slate-400">µg/m³</span>
            </div>
            <div className="mt-1.5 text-xs text-slate-500">
              WHO 24h guideline: 15.0 µg/m³
            </div>
          </div>

          <div className="rounded-xl bg-[#0C182B] border border-slate-800/80 p-5">
            <div className="text-xs text-slate-400">Data Classification</div>
            <div className="mt-2 text-base font-semibold text-teal-300">
              Open-Meteo CAMS Model
            </div>
            <div className="mt-1.5 text-xs text-slate-500">
              {bundle.aqiScale} · Modeled analysis
            </div>
          </div>
        </div>
      </section>

      {/* Three City Cards */}
      <section aria-label="City air quality readings">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {bundle.cities.map((dataset) => {
            const { city, current, error } = dataset;
            const aqiCat = getUsAqiCategory(current.usAqi);
            return (
              <article
                key={city.id}
                className="rounded-xl bg-[#0C182B] border border-slate-800/80 p-6 flex flex-col justify-between gap-5"
              >
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="text-lg font-semibold text-slate-50">{city.name}</h3>
                      <div className="text-xs text-slate-400 font-mono tabular-nums mt-0.5">
                        {city.latitude.toFixed(4)}°N, {city.longitude.toFixed(4)}°E
                      </div>
                    </div>
                    <div className="text-right">
                      <div className={`text-xs font-semibold ${aqiCat.textClass}`}>
                        {aqiCat.shortLabel}
                      </div>
                      <div className="text-[11px] text-slate-500 font-mono">US AQI</div>
                    </div>
                  </div>

                  {error ? (
                    <p className="text-sm text-amber-400">
                      Upstream error for {city.name}: {error}
                    </p>
                  ) : (
                    <>
                      {/* Primary AQI Readout */}
                      <div className="flex items-baseline justify-between gap-4 pb-4 border-b border-slate-800/70">
                        <div className="flex items-baseline gap-2.5">
                          <span
                            className="text-4xl font-bold font-mono tabular-nums tracking-tight"
                            style={{ color: aqiCat.color }}
                          >
                            {formatInteger(current.usAqi)}
                          </span>
                          <span className="text-xs text-slate-400 font-mono">
                            / 500 ({aqiCat.range})
                          </span>
                        </div>
                        <span
                          className="h-2.5 w-2.5 rounded-sm shrink-0"
                          style={{ backgroundColor: aqiCat.color }}
                          aria-hidden="true"
                        />
                      </div>

                      {/* Pollutants Row */}
                      <div className="grid grid-cols-3 gap-3 pb-4 border-b border-slate-800/70">
                        <div>
                          <div className="text-xs text-slate-400">PM2.5</div>
                          <div className="mt-1 text-base font-semibold font-mono tabular-nums text-slate-100">
                            {formatMetric(current.pm25)}
                          </div>
                          <div className="text-[11px] font-mono text-slate-500">µg/m³</div>
                        </div>
                        <div>
                          <div className="text-xs text-slate-400">PM10</div>
                          <div className="mt-1 text-base font-semibold font-mono tabular-nums text-slate-100">
                            {formatMetric(current.pm10)}
                          </div>
                          <div className="text-[11px] font-mono text-slate-500">µg/m³</div>
                        </div>
                        <div>
                          <div className="text-xs text-slate-400">NO₂</div>
                          <div className="mt-1 text-base font-semibold font-mono tabular-nums text-slate-100">
                            {formatMetric(current.no2)}
                          </div>
                          <div className="text-[11px] font-mono text-slate-500">µg/m³</div>
                        </div>
                      </div>

                      {/* Meteorology Row */}
                      <div className="grid grid-cols-3 gap-3">
                        <div>
                          <div className="text-xs text-slate-400">Temp</div>
                          <div className="mt-1 text-sm font-medium font-mono tabular-nums text-slate-200">
                            {current.temperature !== null ? `${formatMetric(current.temperature)}°C` : 'N/A'}
                          </div>
                        </div>
                        <div>
                          <div className="text-xs text-slate-400">Humidity</div>
                          <div className="mt-1 text-sm font-medium font-mono tabular-nums text-slate-200">
                            {current.humidity !== null ? `${formatInteger(current.humidity)}%` : 'N/A'}
                          </div>
                        </div>
                        <div>
                          <div className="text-xs text-slate-400">Wind</div>
                          <div className="mt-1 text-sm font-medium font-mono tabular-nums text-slate-200">
                            {current.windSpeed !== null ? `${formatMetric(current.windSpeed)} km/h` : 'N/A'}
                          </div>
                        </div>
                      </div>
                    </>
                  )}
                </div>

                <div className="pt-3 border-t border-slate-800/70 flex items-center justify-between gap-2">
                  <span className="text-[11px] text-slate-500 font-mono tabular-nums">
                    {current.time ? `${current.time.replace('T', ' ')} PKT` : 'Time N/A'}
                  </span>
                  <button
                    type="button"
                    onClick={() => onSelectCityMonitoring(city.id)}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-teal-400 hover:text-teal-300 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <span>Detailed Monitoring</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Overview Charts Grid */}
      <section className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* City Comparison Bar Chart (strictly separated units: µg/m³ vs US AQI) */}
        <div className="rounded-xl bg-[#0C182B] border border-slate-800/80 p-6 flex flex-col">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 mb-5">
            <div>
              <h3 className="text-base font-semibold text-slate-100">
                {comparisonMode === 'concentrations'
                  ? 'City-to-City Pollutant Concentrations (µg/m³)'
                  : 'City-to-City US EPA AQI & Sub-Indices'}
              </h3>
              <p className="text-xs text-slate-400 mt-1">
                {comparisonMode === 'concentrations'
                  ? 'Mass concentrations of PM2.5, PM10, and NO₂ (µg/m³); separated from AQI scale for unit accuracy.'
                  : 'Dimensionless US EPA AQI (0–500) overall index and pollutant sub-indices across all three cities.'}
              </p>
            </div>
            <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#07101D] border border-slate-800/80 shrink-0">
              <button
                type="button"
                onClick={() => setComparisonMode('concentrations')}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  comparisonMode === 'concentrations'
                    ? 'bg-teal-600 text-white'
                    : 'text-slate-400 hover:text-slate-100'
                }`}
              >
                µg/m³
              </button>
              <button
                type="button"
                onClick={() => setComparisonMode('aqi')}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  comparisonMode === 'aqi'
                    ? 'bg-teal-600 text-white'
                    : 'text-slate-400 hover:text-slate-100'
                }`}
              >
                US AQI
              </button>
            </div>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={comparisonBarData} margin={{ top: 8, right: 12, left: 0, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                <XAxis dataKey="city" stroke="#94A3B8" fontSize={12} />
                <YAxis
                  stroke="#94A3B8"
                  fontSize={12}
                  unit={comparisonMode === 'concentrations' ? '' : ''}
                />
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
                {comparisonMode === 'concentrations' ? (
                  <>
                    <Bar dataKey="pm25" name="PM2.5 (µg/m³)" fill="#F97316" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="pm10" name="PM10 (µg/m³)" fill="#38BDF8" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="no2" name="NO₂ (µg/m³)" fill="#EAB308" radius={[4, 4, 0, 0]} />
                  </>
                ) : (
                  <>
                    <Bar dataKey="usAqi" name="Overall US AQI" fill="#14B8A6" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="usAqiPm25" name="PM2.5 Sub-AQI" fill="#F97316" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="usAqiPm10" name="PM10 Sub-AQI" fill="#38BDF8" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="usAqiNo2" name="NO₂ Sub-AQI" fill="#EAB308" radius={[4, 4, 0, 0]} />
                  </>
                )}
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Recent 24h Pollution Trend Chart */}
        <div className="rounded-xl bg-[#0C182B] border border-slate-800/80 p-6 flex flex-col">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 mb-5">
            <div>
              <h3 className="text-base font-semibold text-slate-100">
                Recent 24-Hour Pollution Trend
              </h3>
              <p className="text-xs text-slate-400 mt-1">
                Hourly {TREND_METRIC_META[trendMetric].label} ({TREND_METRIC_META[trendMetric].unit}) trajectory across all three cities (PKT).
              </p>
            </div>
            <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#07101D] border border-slate-800/80 shrink-0">
              {(Object.keys(TREND_METRIC_META) as TrendMetric[]).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setTrendMetric(m)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                    trendMetric === m
                      ? 'bg-teal-600 text-white'
                      : 'text-slate-400 hover:text-slate-100'
                  }`}
                >
                  {TREND_METRIC_META[m].label}
                </button>
              ))}
            </div>
          </div>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={recent24hSeries} margin={{ top: 8, right: 12, left: 0, bottom: 4 }}>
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
                <Line
                  type="monotone"
                  dataKey="lahore"
                  name="Lahore"
                  stroke={CITY_CHART_COLORS.lahore}
                  strokeWidth={2}
                  dot={false}
                  connectNulls={false}
                />
                <Line
                  type="monotone"
                  dataKey="gujranwala"
                  name="Gujranwala"
                  stroke={CITY_CHART_COLORS.gujranwala}
                  strokeWidth={2}
                  dot={false}
                  connectNulls={false}
                />
                <Line
                  type="monotone"
                  dataKey="faisalabad"
                  name="Faisalabad"
                  stroke={CITY_CHART_COLORS.faisalabad}
                  strokeWidth={2}
                  dot={false}
                  connectNulls={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      <DataAttributionBar
        bundle={bundle}
        dataTypeLabel="Current & Recent 24-Hour Modeled Atmospheric Analysis"
      />
    </div>
  );
}
