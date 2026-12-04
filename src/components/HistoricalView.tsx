import { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { AirQualityBundle, CityId } from '../types/airQuality';
import type { HistoryWindowDays } from '../hooks/useAirQualityData';
import {
  CITY_CHART_COLORS,
  computeStats,
  formatDateShort,
  formatHourLabel,
  formatMetric,
} from '../utils/aqi';
import { DataAttributionBar } from './DataAttributionBar';

interface HistoricalViewProps {
  bundle: AirQualityBundle;
  selectedCityId: CityId;
  onSelectCity: (cityId: CityId) => void;
  pastDays: HistoryWindowDays;
  onChangePastDays: (days: HistoryWindowDays) => void;
}

type WeatherVar = 'temperatureMean' | 'humidityMean' | 'windSpeedMean';
type CityCompareMetric = 'pm25Mean' | 'pm10Mean' | 'no2Mean' | 'usAqiMean';

const WEATHER_META: Record<WeatherVar, { label: string; unit: string; color: string }> = {
  temperatureMean: { label: 'Temperature', unit: '°C', color: '#F59E0B' },
  humidityMean: { label: 'Relative Humidity', unit: '%', color: '#38BDF8' },
  windSpeedMean: { label: 'Wind Speed', unit: 'km/h', color: '#10B981' },
};

const COMPARE_META: Record<CityCompareMetric, { label: string; unit: string }> = {
  pm25Mean: { label: 'Daily Mean PM2.5', unit: 'µg/m³' },
  pm10Mean: { label: 'Daily Mean PM10', unit: 'µg/m³' },
  no2Mean: { label: 'Daily Mean NO₂', unit: 'µg/m³' },
  usAqiMean: { label: 'Daily Mean US AQI', unit: 'index' },
};

export function HistoricalView({
  bundle,
  selectedCityId,
  onSelectCity,
  pastDays,
  onChangePastDays,
}: HistoricalViewProps) {
  const [weatherVar, setWeatherVar] = useState<WeatherVar>('windSpeedMean');
  const [compareMetric, setCompareMetric] = useState<CityCompareMetric>('pm25Mean');

  const dataset =
    bundle.cities.find((c) => c.city.id === selectedCityId) ?? bundle.cities[0];

  const hourlyWindowData = useMemo(() => {
    // Show up to the latest 96 hourly points (4 days) for crisp hourly resolution without axis overlap
    const slice = dataset.historicalHourly.slice(-96);
    return slice.map((pt) => ({
      label: formatHourLabel(pt.time),
      pm25: pt.pm25,
      pm10: pt.pm10,
      no2: pt.no2,
    }));
  }, [dataset.historicalHourly]);

  const dailyData = useMemo(() => {
    return dataset.historicalDaily.map((d) => ({
      ...d,
      label: formatDateShort(d.date),
    }));
  }, [dataset.historicalDaily]);

  const periodStats = useMemo(() => {
    const pm25 = computeStats(dataset.historicalHourly.map((p) => p.pm25));
    const pm10 = computeStats(dataset.historicalHourly.map((p) => p.pm10));
    const no2 = computeStats(dataset.historicalHourly.map((p) => p.no2));
    const aqi = computeStats(dataset.historicalHourly.map((p) => p.usAqi));
    return { pm25, pm10, no2, aqi };
  }, [dataset.historicalHourly]);

  const cityComparisonDaily = useMemo(() => {
    const lahore = bundle.cities.find((c) => c.city.id === 'lahore');
    const gujranwala = bundle.cities.find((c) => c.city.id === 'gujranwala');
    const faisalabad = bundle.cities.find((c) => c.city.id === 'faisalabad');

    const baseDates = (lahore?.historicalDaily ?? gujranwala?.historicalDaily ?? []).map((d) => d.date);
    const lahMap = new Map((lahore?.historicalDaily ?? []).map((d) => [d.date, d]));
    const gujMap = new Map((gujranwala?.historicalDaily ?? []).map((d) => [d.date, d]));
    const faiMap = new Map((faisalabad?.historicalDaily ?? []).map((d) => [d.date, d]));

    return baseDates.map((date) => ({
      date,
      label: formatDateShort(date),
      lahore: lahMap.get(date)?.[compareMetric] ?? null,
      gujranwala: gujMap.get(date)?.[compareMetric] ?? null,
      faisalabad: faiMap.get(date)?.[compareMetric] ?? null,
    }));
  }, [bundle.cities, compareMetric]);

  return (
    <div className="space-y-8">
      {/* Header & Controls */}
      <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-semibold text-slate-50 tracking-tight">
            Historical Pollution &amp; Meteorological Analysis
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            Historical assimilated reanalysis dataset (Open-Meteo CAMS &amp; Weather Archive) over the past {pastDays} days.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* City Selector */}
          <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#0C182B] border border-slate-800/80">
            {bundle.cities.map((c) => (
              <button
                key={c.city.id}
                type="button"
                onClick={() => onSelectCity(c.city.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  c.city.id === dataset.city.id
                    ? 'bg-teal-600 text-white'
                    : 'text-slate-400 hover:text-slate-100'
                }`}
              >
                {c.city.name}
              </button>
            ))}
          </div>

          {/* Window Selector */}
          <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#0C182B] border border-slate-800/80">
            {([7, 14, 30] as HistoryWindowDays[]).map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => onChangePastDays(d)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  pastDays === d
                    ? 'bg-sky-600 text-white'
                    : 'text-slate-400 hover:text-slate-100'
                }`}
              >
                {d} Days
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Period Summary Stats */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl bg-[#0C182B] border border-slate-800/80 p-5">
          <div className="text-xs text-slate-400">{dataset.city.name} Mean PM2.5 ({pastDays}d)</div>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="text-2xl font-semibold font-mono tabular-nums text-slate-50">
              {formatMetric(periodStats.pm25.mean)}
            </span>
            <span className="text-xs font-mono text-slate-500">µg/m³</span>
          </div>
          <div className="mt-1.5 text-xs text-slate-500 font-mono tabular-nums">
            Min {formatMetric(periodStats.pm25.min)} · Max {formatMetric(periodStats.pm25.max)}
          </div>
        </div>

        <div className="rounded-xl bg-[#0C182B] border border-slate-800/80 p-5">
          <div className="text-xs text-slate-400">{dataset.city.name} Mean PM10 ({pastDays}d)</div>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="text-2xl font-semibold font-mono tabular-nums text-slate-50">
              {formatMetric(periodStats.pm10.mean)}
            </span>
            <span className="text-xs font-mono text-slate-500">µg/m³</span>
          </div>
          <div className="mt-1.5 text-xs text-slate-500 font-mono tabular-nums">
            Min {formatMetric(periodStats.pm10.min)} · Max {formatMetric(periodStats.pm10.max)}
          </div>
        </div>

        <div className="rounded-xl bg-[#0C182B] border border-slate-800/80 p-5">
          <div className="text-xs text-slate-400">{dataset.city.name} Mean NO₂ ({pastDays}d)</div>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="text-2xl font-semibold font-mono tabular-nums text-slate-50">
              {formatMetric(periodStats.no2.mean)}
            </span>
            <span className="text-xs font-mono text-slate-500">µg/m³</span>
          </div>
          <div className="mt-1.5 text-xs text-slate-500 font-mono tabular-nums">
            Min {formatMetric(periodStats.no2.min)} · Max {formatMetric(periodStats.no2.max)}
          </div>
        </div>

        <div className="rounded-xl bg-[#0C182B] border border-slate-800/80 p-5">
          <div className="text-xs text-slate-400">Hourly Observations Analyzed</div>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="text-2xl font-semibold font-mono tabular-nums text-teal-300">
              {periodStats.pm25.count}
            </span>
            <span className="text-xs font-mono text-slate-500">hours</span>
          </div>
          <div className="mt-1.5 text-xs text-slate-500">
            Modeled reanalysis · Missing kept null
          </div>
        </div>
      </section>

      {/* Hourly & Daily Trend Charts */}
      <section className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* Hourly Pollution Trends */}
        <div className="rounded-xl bg-[#0C182B] border border-slate-800/80 p-6">
          <div className="mb-5">
            <h3 className="text-base font-semibold text-slate-100">
              Hourly Pollution Trend — {dataset.city.name} (Latest 96 Hours)
            </h3>
            <p className="text-xs text-slate-400 mt-1">
              Diurnal fluctuation of PM2.5, PM10, and NO₂ (µg/m³) from assimilated hourly reanalysis records.
            </p>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={hourlyWindowData} margin={{ top: 8, right: 12, left: 0, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                <XAxis dataKey="label" stroke="#94A3B8" fontSize={11} minTickGap={42} />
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
                <Line type="monotone" dataKey="pm10" name="PM10 (µg/m³)" stroke="#38BDF8" strokeWidth={1.75} dot={false} />
                <Line type="monotone" dataKey="no2" name="NO₂ (µg/m³)" stroke="#EAB308" strokeWidth={1.75} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Daily Pollution Trends */}
        <div className="rounded-xl bg-[#0C182B] border border-slate-800/80 p-6">
          <div className="mb-5">
            <h3 className="text-base font-semibold text-slate-100">
              Daily Mean vs. Peak PM2.5 — {dataset.city.name} ({dailyData.length} Complete Days)
            </h3>
            <p className="text-xs text-slate-400 mt-1">
              Daily arithmetic mean and daily hourly maximum PM2.5 (µg/m³) computed from complete 24-hour modeled reanalysis days.
              {dataset.excludedPartialDay
                ? ` Incomplete current day (${dataset.excludedPartialDay.date}, ${dataset.excludedPartialDay.sampleCount}h) excluded from daily means to avoid partial-day bias.`
                : ''}
            </p>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={dailyData} margin={{ top: 8, right: 12, left: 0, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                <XAxis dataKey="label" stroke="#94A3B8" fontSize={11} minTickGap={16} />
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
                <Area
                  type="monotone"
                  dataKey="pm25Max"
                  name="Daily Peak PM2.5 (µg/m³)"
                  stroke="#EF4444"
                  fill="#EF4444"
                  fillOpacity={0.12}
                  strokeWidth={1.75}
                />
                <Area
                  type="monotone"
                  dataKey="pm25Mean"
                  name="Daily Mean PM2.5 (µg/m³)"
                  stroke="#14B8A6"
                  fill="#14B8A6"
                  fillOpacity={0.18}
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      {/* PM2.5 vs PM10 Comparison & Weather vs Pollution */}
      <section className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* PM2.5 & PM10 Comparison */}
        <div className="rounded-xl bg-[#0C182B] border border-slate-800/80 p-6">
          <div className="mb-5">
            <h3 className="text-base font-semibold text-slate-100">
              Daily PM2.5 vs. PM10 Comparison — {dataset.city.name}
            </h3>
            <p className="text-xs text-slate-400 mt-1">
              Contrasting fine combustion aerosols (PM2.5) against total coarse inhalable particulates (PM10).
            </p>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={dailyData} margin={{ top: 8, right: 12, left: 0, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                <XAxis dataKey="label" stroke="#94A3B8" fontSize={11} minTickGap={16} />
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
                <Bar dataKey="pm25Mean" name="PM2.5 Daily Mean (µg/m³)" fill="#F97316" radius={[3, 3, 0, 0]} />
                <Bar dataKey="pm10Mean" name="PM10 Daily Mean (µg/m³)" fill="#38BDF8" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Weather vs Pollution Dual-Axis */}
        <div className="rounded-xl bg-[#0C182B] border border-slate-800/80 p-6">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 mb-5">
            <div>
              <h3 className="text-base font-semibold text-slate-100">
                Weather vs. PM2.5 — {dataset.city.name}
              </h3>
              <p className="text-xs text-slate-400 mt-1">
                Dual-axis comparison of daily mean PM2.5 (µg/m³) against {WEATHER_META[weatherVar].label.toLowerCase()}.
              </p>
            </div>
            <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#07101D] border border-slate-800/80 shrink-0">
              {(Object.keys(WEATHER_META) as WeatherVar[]).map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setWeatherVar(key)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                    weatherVar === key
                      ? 'bg-teal-600 text-white'
                      : 'text-slate-400 hover:text-slate-100'
                  }`}
                >
                  {WEATHER_META[key].label.split(' ')[0]}
                </button>
              ))}
            </div>
          </div>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={dailyData} margin={{ top: 8, right: 12, left: 0, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                <XAxis dataKey="label" stroke="#94A3B8" fontSize={11} minTickGap={16} />
                <YAxis yAxisId="left" stroke="#F97316" fontSize={11} />
                <YAxis yAxisId="right" orientation="right" stroke={WEATHER_META[weatherVar].color} fontSize={11} />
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
                <Bar
                  yAxisId="left"
                  dataKey="pm25Mean"
                  name="Daily Mean PM2.5 (µg/m³)"
                  fill="#F97316"
                  fillOpacity={0.75}
                  radius={[3, 3, 0, 0]}
                />
                <Line
                  yAxisId="right"
                  type="monotone"
                  dataKey={weatherVar}
                  name={`${WEATHER_META[weatherVar].label} (${WEATHER_META[weatherVar].unit})`}
                  stroke={WEATHER_META[weatherVar].color}
                  strokeWidth={2.2}
                  dot={{ r: 2.5 }}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      {/* City-to-City Historical Comparison */}
      <section className="rounded-xl bg-[#0C182B] border border-slate-800/80 p-6">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 mb-5">
          <div>
            <h3 className="text-base font-semibold text-slate-100">
              Multi-City Historical Comparison ({pastDays} Days)
            </h3>
            <p className="text-xs text-slate-400 mt-1">
              {COMPARE_META[compareMetric].label} ({COMPARE_META[compareMetric].unit}) across Lahore, Gujranwala, and Faisalabad.
            </p>
          </div>
          <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#07101D] border border-slate-800/80 shrink-0">
            {(Object.keys(COMPARE_META) as CityCompareMetric[]).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setCompareMetric(m)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  compareMetric === m
                    ? 'bg-teal-600 text-white'
                    : 'text-slate-400 hover:text-slate-100'
                }`}
              >
                {m === 'pm25Mean' ? 'PM2.5' : m === 'pm10Mean' ? 'PM10' : m === 'no2Mean' ? 'NO₂' : 'US AQI'}
              </button>
            ))}
          </div>
        </div>

        <div className="h-80 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={cityComparisonDaily} margin={{ top: 8, right: 16, left: 0, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
              <XAxis dataKey="label" stroke="#94A3B8" fontSize={11} minTickGap={16} />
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
              <Line type="monotone" dataKey="lahore" name="Lahore" stroke={CITY_CHART_COLORS.lahore} strokeWidth={2.2} dot={{ r: 2 }} />
              <Line type="monotone" dataKey="gujranwala" name="Gujranwala" stroke={CITY_CHART_COLORS.gujranwala} strokeWidth={2.2} dot={{ r: 2 }} />
              <Line type="monotone" dataKey="faisalabad" name="Faisalabad" stroke={CITY_CHART_COLORS.faisalabad} strokeWidth={2.2} dot={{ r: 2 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </section>

      <DataAttributionBar
        bundle={bundle}
        dataTypeLabel={`Historical Assimilated Reanalysis Data — Past ${pastDays} Days`}
      />
    </div>
  );
}
