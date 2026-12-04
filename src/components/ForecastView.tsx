import { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Info } from 'lucide-react';
import type { AirQualityBundle, CityId } from '../types/airQuality';
import {
  CITY_CHART_COLORS,
  computeStats,
  formatHourLabel,
  formatInteger,
  formatMetric,
  getUsAqiCategory,
} from '../utils/aqi';
import { DataAttributionBar } from './DataAttributionBar';

interface ForecastViewProps {
  bundle: AirQualityBundle;
  selectedCityId: CityId;
  onSelectCity: (cityId: CityId) => void;
}

type HorizonHours = 24 | 48 | 72;

export function ForecastView({
  bundle,
  selectedCityId,
  onSelectCity,
}: ForecastViewProps) {
  const [horizon, setHorizon] = useState<HorizonHours>(48);

  const dataset =
    bundle.cities.find((c) => c.city.id === selectedCityId) ?? bundle.cities[0];

  const slicedForecast = useMemo(() => {
    return dataset.forecast72h.slice(0, horizon).map((pt) => ({
      ...pt,
      label: formatHourLabel(pt.time),
    }));
  }, [dataset.forecast72h, horizon]);

  const summary = useMemo(() => {
    const pm25 = computeStats(slicedForecast.map((p) => p.pm25));
    const pm10 = computeStats(slicedForecast.map((p) => p.pm10));
    const no2 = computeStats(slicedForecast.map((p) => p.no2));
    const aqi = computeStats(slicedForecast.map((p) => p.usAqi));
    const temp = computeStats(slicedForecast.map((p) => p.temperature));
    const humidity = computeStats(slicedForecast.map((p) => p.humidity));
    const wind = computeStats(slicedForecast.map((p) => p.windSpeed));

    let peakAqiTime: string | null = null;
    let peakAqiValue = -Infinity;
    for (const p of slicedForecast) {
      if (p.usAqi !== null && Number.isFinite(p.usAqi) && p.usAqi > peakAqiValue) {
        peakAqiValue = p.usAqi;
        peakAqiTime = formatHourLabel(p.time);
      }
    }

    return { pm25, pm10, no2, aqi, temp, humidity, wind, peakAqiTime };
  }, [slicedForecast]);

  const multiCityForecast = useMemo(() => {
    const lahore = bundle.cities.find((c) => c.city.id === 'lahore');
    const gujranwala = bundle.cities.find((c) => c.city.id === 'gujranwala');
    const faisalabad = bundle.cities.find((c) => c.city.id === 'faisalabad');

    const base = (lahore?.forecast72h ?? gujranwala?.forecast72h ?? []).slice(0, horizon);
    const lahMap = new Map((lahore?.forecast72h ?? []).map((p) => [p.time, p]));
    const gujMap = new Map((gujranwala?.forecast72h ?? []).map((p) => [p.time, p]));
    const faiMap = new Map((faisalabad?.forecast72h ?? []).map((p) => [p.time, p]));

    return base.map((pt) => ({
      label: formatHourLabel(pt.time),
      lahore: lahMap.get(pt.time)?.pm25 ?? null,
      gujranwala: gujMap.get(pt.time)?.pm25 ?? null,
      faisalabad: faiMap.get(pt.time)?.pm25 ?? null,
    }));
  }, [bundle.cities, horizon]);

  const peakAqiCat = getUsAqiCategory(summary.aqi.max);

  return (
    <div className="space-y-8">
      {/* Header & Controls */}
      <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-semibold text-slate-50 tracking-tight">
            Short-Term Pollution Forecast ({horizon}-Hour Horizon)
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            External atmospheric chemical-transport model projections for PM2.5, PM10, NO₂, and US EPA AQI.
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

          {/* Horizon Selector */}
          <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#0C182B] border border-slate-800/80">
            {([24, 48, 72] as HorizonHours[]).map((h) => (
              <button
                key={h}
                type="button"
                onClick={() => setHorizon(h)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  horizon === h
                    ? 'bg-sky-600 text-white'
                    : 'text-slate-400 hover:text-slate-100'
                }`}
              >
                {h}-Hour
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* External Atmospheric Model Disclosure */}
      <section className="rounded-xl bg-[#0C182B] border border-sky-900/60 p-5 flex items-start gap-3.5">
        <Info className="w-5 h-5 text-sky-400 shrink-0 mt-0.5" aria-hidden="true" />
        <div className="space-y-1 text-sm">
          <div className="font-semibold text-slate-100">
            External Atmospheric Model Forecast Notice
          </div>
          <p className="text-slate-300 leading-relaxed text-xs sm:text-sm">
            These {horizon}-hour projections are retrieved directly from the{' '}
            <span className="text-sky-300 font-medium">Open-Meteo / ECMWF CAMS Global Atmospheric Composition Forecast</span>.
            They represent external numerical atmospheric model outputs and are{' '}
            <span className="text-slate-100 font-medium">not</span> predictions from a custom-trained local machine-learning model.
          </p>
        </div>
      </section>

      {/* Forecast Summary Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl bg-[#0C182B] border border-slate-800/80 p-5">
          <div className="text-xs text-slate-400">Forecast Peak US AQI ({horizon}h)</div>
          <div className="mt-2 flex items-baseline justify-between gap-2">
            <span
              className="text-3xl font-bold font-mono tabular-nums"
              style={{ color: peakAqiCat.color }}
            >
              {formatInteger(summary.aqi.max)}
            </span>
            <span className={`text-xs font-semibold ${peakAqiCat.textClass}`}>
              {peakAqiCat.shortLabel}
            </span>
          </div>
          <div className="mt-1.5 text-xs text-slate-500 font-mono tabular-nums">
            Mean {formatInteger(summary.aqi.mean)} · Peak {summary.peakAqiTime ?? 'N/A'}
          </div>
        </div>

        <div className="rounded-xl bg-[#0C182B] border border-slate-800/80 p-5">
          <div className="text-xs text-slate-400">Forecast Mean PM2.5 ({horizon}h)</div>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="text-3xl font-bold font-mono tabular-nums text-slate-50">
              {formatMetric(summary.pm25.mean)}
            </span>
            <span className="text-xs font-mono text-slate-500">µg/m³</span>
          </div>
          <div className="mt-1.5 text-xs text-slate-500 font-mono tabular-nums">
            Range {formatMetric(summary.pm25.min)}–{formatMetric(summary.pm25.max)} µg/m³
          </div>
        </div>

        <div className="rounded-xl bg-[#0C182B] border border-slate-800/80 p-5">
          <div className="text-xs text-slate-400">Forecast Mean PM10 ({horizon}h)</div>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="text-3xl font-bold font-mono tabular-nums text-slate-50">
              {formatMetric(summary.pm10.mean)}
            </span>
            <span className="text-xs font-mono text-slate-500">µg/m³</span>
          </div>
          <div className="mt-1.5 text-xs text-slate-500 font-mono tabular-nums">
            Range {formatMetric(summary.pm10.min)}–{formatMetric(summary.pm10.max)} µg/m³
          </div>
        </div>

        <div className="rounded-xl bg-[#0C182B] border border-slate-800/80 p-5">
          <div className="text-xs text-slate-400">Forecast Mean NO₂ ({horizon}h)</div>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="text-3xl font-bold font-mono tabular-nums text-slate-50">
              {formatMetric(summary.no2.mean)}
            </span>
            <span className="text-xs font-mono text-slate-500">µg/m³</span>
          </div>
          <div className="mt-1.5 text-xs text-slate-500 font-mono tabular-nums">
            Range {formatMetric(summary.no2.min)}–{formatMetric(summary.no2.max)} µg/m³
          </div>
        </div>
      </section>

      {/* Primary Forecast Charts */}
      <section className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* Pollutants Forecast */}
        <div className="rounded-xl bg-[#0C182B] border border-slate-800/80 p-6">
          <div className="mb-5">
            <h3 className="text-base font-semibold text-slate-100">
              {dataset.city.name} — {horizon}-Hour Pollutant Forecast
            </h3>
            <p className="text-xs text-slate-400 mt-1">
              Projected hourly PM2.5, PM10, and NO₂ (µg/m³) from Open-Meteo CAMS atmospheric model.
            </p>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={slicedForecast} margin={{ top: 8, right: 12, left: 0, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                <XAxis dataKey="label" stroke="#94A3B8" fontSize={11} minTickGap={34} />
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
                <Line type="monotone" dataKey="pm25" name="PM2.5 Forecast (µg/m³)" stroke="#F97316" strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="pm10" name="PM10 Forecast (µg/m³)" stroke="#38BDF8" strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="no2" name="NO₂ Forecast (µg/m³)" stroke="#EAB308" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* US AQI Forecast */}
        <div className="rounded-xl bg-[#0C182B] border border-slate-800/80 p-6">
          <div className="mb-5">
            <h3 className="text-base font-semibold text-slate-100">
              {dataset.city.name} — {horizon}-Hour US EPA AQI Trajectory
            </h3>
            <p className="text-xs text-slate-400 mt-1">
              Projected hourly US AQI with reference lines at 100 (Sensitive Groups) and 150 (Unhealthy).
            </p>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={slicedForecast} margin={{ top: 8, right: 12, left: 0, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                <XAxis dataKey="label" stroke="#94A3B8" fontSize={11} minTickGap={34} />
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
                <ReferenceLine y={100} stroke="#EAB308" strokeDasharray="4 4" />
                <ReferenceLine y={150} stroke="#EF4444" strokeDasharray="4 4" />
                <Area
                  type="monotone"
                  dataKey="usAqi"
                  name="US AQI Forecast"
                  stroke="#14B8A6"
                  fill="#14B8A6"
                  fillOpacity={0.16}
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      {/* Multi-City Forecast & Forecasted Meteorology */}
      <section className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <div className="rounded-xl bg-[#0C182B] border border-slate-800/80 p-6">
          <div className="mb-5">
            <h3 className="text-base font-semibold text-slate-100">
              Regional PM2.5 Forecast Comparison — Next {horizon} Hours
            </h3>
            <p className="text-xs text-slate-400 mt-1">
              Projected fine particulate concentrations (µg/m³) across Lahore, Gujranwala, and Faisalabad.
            </p>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={multiCityForecast} margin={{ top: 8, right: 12, left: 0, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                <XAxis dataKey="label" stroke="#94A3B8" fontSize={11} minTickGap={34} />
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
                <Line type="monotone" dataKey="lahore" name="Lahore" stroke={CITY_CHART_COLORS.lahore} strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="gujranwala" name="Gujranwala" stroke={CITY_CHART_COLORS.gujranwala} strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="faisalabad" name="Faisalabad" stroke={CITY_CHART_COLORS.faisalabad} strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl bg-[#0C182B] border border-slate-800/80 p-6">
          <div className="mb-4">
            <h3 className="text-base font-semibold text-slate-100">
              {dataset.city.name} — {horizon}-Hour Meteorological Forecast
            </h3>
            <p className="text-xs text-slate-400 mt-1 font-mono tabular-nums">
              Temp {formatMetric(summary.temp.min)}–{formatMetric(summary.temp.max)}°C · Humidity {formatInteger(summary.humidity.min)}–{formatInteger(summary.humidity.max)}% · Wind {formatMetric(summary.wind.min)}–{formatMetric(summary.wind.max)} km/h
            </p>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={slicedForecast} margin={{ top: 8, right: 12, left: 0, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                <XAxis dataKey="label" stroke="#94A3B8" fontSize={11} minTickGap={34} />
                <YAxis yAxisId="left" stroke="#F59E0B" fontSize={11} />
                <YAxis yAxisId="right" orientation="right" stroke="#38BDF8" fontSize={11} />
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
                <Line yAxisId="left" type="monotone" dataKey="temperature" name="Temperature (°C)" stroke="#F59E0B" strokeWidth={2} dot={false} />
                <Line yAxisId="left" type="monotone" dataKey="windSpeed" name="Wind Speed (km/h)" stroke="#14B8A6" strokeWidth={2} dot={false} />
                <Line yAxisId="right" type="monotone" dataKey="humidity" name="Humidity (%)" stroke="#38BDF8" strokeWidth={1.75} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      {/* Forecast Explanations & Future ML Development Roadmap */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-xl bg-[#0C182B] border border-slate-800/80 p-6 space-y-3">
          <h3 className="text-base font-semibold text-slate-100">
            Interpreting Atmospheric Model Forecasts
          </h3>
          <p className="text-sm text-slate-300 leading-relaxed">
            Open-Meteo delivers hourly atmospheric composition forecasts derived from the European Centre for Medium-Range Weather Forecasts (ECMWF) Copernicus Atmosphere Monitoring Service (CAMS). These numerical models simulate emissions, chemical transformations, and meteorological transport across a ~40 km spatial grid.
          </p>
          <p className="text-sm text-slate-400 leading-relaxed">
            Forecast uncertainty increases from 24 hours to 72 hours, especially during shallow winter boundary-layer inversions, nocturnal wind calms, or localized biomass burning events across Punjab that occur below the model grid scale.
          </p>
        </div>

        <div className="rounded-xl bg-[#0C182B] border border-slate-800/80 p-6 space-y-4">
          <div>
            <h3 className="text-base font-semibold text-slate-100">
              Future Machine Learning Phase (Planned)
            </h3>
            <p className="text-xs text-slate-400 mt-1">
              No synthetic or placeholder ML model is active in this MVP. The next research phase will train supervised models on archived historical data.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-slate-800/70 text-sm">
            <div>
              <div className="text-xs font-medium text-teal-400">Candidate Algorithms</div>
              <ul className="mt-1.5 space-y-1 text-slate-300 text-xs">
                <li>Random Forest Regressor</li>
                <li>XGBoost (Extreme Gradient Boosting)</li>
                <li>LightGBM (Gradient Boosted Trees)</li>
              </ul>
            </div>
            <div>
              <div className="text-xs font-medium text-sky-400">Evaluation &amp; Tooling</div>
              <ul className="mt-1.5 space-y-1 text-slate-300 text-xs">
                <li>Metrics: MAE, RMSE, and R-squared (R²)</li>
                <li>Stack: Python, Pandas, Scikit-learn</li>
                <li>Features: Lagged pollutants + weather + hour/season</li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      <DataAttributionBar
        bundle={bundle}
        dataTypeLabel={`External Atmospheric Model Forecast — ${horizon}-Hour Horizon (Open-Meteo CAMS)`}
      />
    </div>
  );
}
