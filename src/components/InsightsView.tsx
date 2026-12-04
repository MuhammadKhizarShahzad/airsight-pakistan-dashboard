import { useMemo } from 'react';
import {
  CartesianGrid,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { AirQualityBundle, CityDataset, CityId } from '../types/airQuality';
import type { HistoryWindowDays } from '../hooks/useAirQualityData';
import {
  computePearsonCorrelation,
  computeStats,
  formatMetric,
} from '../utils/aqi';
import type { CorrelationResult } from '../utils/aqi';
import { DataAttributionBar } from './DataAttributionBar';

interface InsightsViewProps {
  bundle: AirQualityBundle;
  selectedCityId: CityId;
  onSelectCity: (cityId: CityId) => void;
  pastDays: HistoryWindowDays;
  onChangePastDays: (days: HistoryWindowDays) => void;
}

function describeCorrelation(
  corr: CorrelationResult,
  weatherLabel: string,
  cityName: string,
): string {
  if (corr.r === null) {
    return `Insufficient paired hourly observations (n = ${corr.n}) in ${cityName} to evaluate correlation between ${weatherLabel} and PM2.5.`;
  }
  const dirPhrase =
    corr.direction === 'positive'
      ? 'positive linear association (higher values co-occurred with elevated PM2.5)'
      : corr.direction === 'negative'
        ? 'negative linear association (higher values co-occurred with lower PM2.5)'
        : 'negligible linear association across this period';

  return `Observed ${corr.strength.toLowerCase()} ${dirPhrase} in ${cityName} (r = ${corr.r.toFixed(3)}, n = ${corr.n} hourly pairs). Correlation indicates co-variation and does not alone establish direct causation.`;
}

function summarizeCityInsights(dataset: CityDataset) {
  const pm25Vals = dataset.historicalHourly.map((p) => p.pm25);
  const pm10Vals = dataset.historicalHourly.map((p) => p.pm10);
  const no2Vals = dataset.historicalHourly.map((p) => p.no2);
  const windVals = dataset.historicalHourly.map((p) => p.windSpeed);
  const aqiVals = dataset.historicalHourly.map((p) => p.usAqi);

  const pm25Stats = computeStats(pm25Vals);
  const pm10Stats = computeStats(pm10Vals);
  const no2Stats = computeStats(no2Vals);
  const windStats = computeStats(windVals);

  const validPm25 = pm25Vals.filter((v): v is number => v !== null && Number.isFinite(v));
  const whoExceedCount = validPm25.filter((v) => v > 15).length;
  const whoExceedPct = validPm25.length > 0 ? (whoExceedCount / validPm25.length) * 100 : null;

  const validAqi = aqiVals.filter((v): v is number => v !== null && Number.isFinite(v));
  const unhealthyHours = validAqi.filter((v) => v > 150).length;

  const tempCorr = computePearsonCorrelation(dataset.historicalHourly, 'temperature', 'pm25');
  const humidityCorr = computePearsonCorrelation(dataset.historicalHourly, 'humidity', 'pm25');
  const windCorr = computePearsonCorrelation(dataset.historicalHourly, 'windSpeed', 'pm25');

  return {
    city: dataset.city,
    pm25Stats,
    pm10Stats,
    no2Stats,
    windStats,
    whoExceedCount,
    whoExceedPct,
    unhealthyHours,
    totalValidHours: validPm25.length,
    tempCorr,
    humidityCorr,
    windCorr,
  };
}

export function InsightsView({
  bundle,
  selectedCityId,
  onSelectCity,
  pastDays,
  onChangePastDays,
}: InsightsViewProps) {
  const citySummaries = useMemo(
    () => bundle.cities.map(summarizeCityInsights),
    [bundle.cities],
  );

  const selectedDataset =
    bundle.cities.find((c) => c.city.id === selectedCityId) ?? bundle.cities[0];

  const selectedSummary =
    citySummaries.find((s) => s.city.id === selectedDataset.city.id) ?? citySummaries[0];

  const scatterData = useMemo(() => {
    const tempPairs: Array<{ x: number; y: number }> = [];
    const humidityPairs: Array<{ x: number; y: number }> = [];
    const windPairs: Array<{ x: number; y: number }> = [];

    for (const pt of selectedDataset.historicalHourly) {
      if (pt.pm25 === null) continue;
      if (pt.temperature !== null) tempPairs.push({ x: pt.temperature, y: pt.pm25 });
      if (pt.humidity !== null) humidityPairs.push({ x: pt.humidity, y: pt.pm25 });
      if (pt.windSpeed !== null) windPairs.push({ x: pt.windSpeed, y: pt.pm25 });
    }
    return { tempPairs, humidityPairs, windPairs };
  }, [selectedDataset.historicalHourly]);

  const rankedByMeanPm25 = useMemo(() => {
    return citySummaries
      .filter((s) => s.pm25Stats.mean !== null)
      .slice()
      .sort((a, b) => (b.pm25Stats.mean ?? -1) - (a.pm25Stats.mean ?? -1));
  }, [citySummaries]);

  const highestMeanCity = rankedByMeanPm25[0] ?? null;
  const lowestMeanCity =
    rankedByMeanPm25.length > 0 ? rankedByMeanPm25[rankedByMeanPm25.length - 1] : null;

  return (
    <div className="space-y-8">
      {/* Header & City Selector */}
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-semibold text-slate-50 tracking-tight">
            Environmental &amp; Meteorological Insights
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            Empirical correlation analysis computed directly from the past {bundle.pastDays} days of retrieved hourly weather and PM2.5 data.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 self-start md:self-auto">
          <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#0C182B] border border-slate-800/80">
            {bundle.cities.map((c) => (
              <button
                key={c.city.id}
                type="button"
                onClick={() => onSelectCity(c.city.id)}
                className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  c.city.id === selectedDataset.city.id
                    ? 'bg-teal-600 text-white'
                    : 'text-slate-400 hover:text-slate-100'
                }`}
              >
                {c.city.name}
              </button>
            ))}
          </div>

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

      {/* Three Meteorological Relationship Cards + Scatter Plots */}
      <section className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Temperature vs PM2.5 */}
        <article className="rounded-xl bg-[#0C182B] border border-slate-800/80 p-6 flex flex-col justify-between gap-4">
          <div className="space-y-2">
            <div className="flex items-baseline justify-between gap-2">
              <h3 className="text-base font-semibold text-slate-100">
                Temperature vs. PM2.5
              </h3>
              <span className="font-mono tabular-nums text-xs font-semibold text-amber-400 whitespace-nowrap">
                r = {selectedSummary.tempCorr.r !== null ? selectedSummary.tempCorr.r.toFixed(3) : 'N/A'} · n = {selectedSummary.tempCorr.n}
              </span>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              {describeCorrelation(selectedSummary.tempCorr, '2m temperature', selectedDataset.city.name)}
            </p>
          </div>

          <div className="h-56 w-full pt-2">
            <ResponsiveContainer width="100%" height="100%">
              <ScatterChart margin={{ top: 8, right: 12, bottom: 16, left: -8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                <XAxis
                  type="number"
                  dataKey="x"
                  name="Temperature"
                  unit="°C"
                  stroke="#94A3B8"
                  fontSize={11}
                />
                <YAxis
                  type="number"
                  dataKey="y"
                  name="PM2.5"
                  unit=" µg/m³"
                  stroke="#94A3B8"
                  fontSize={11}
                />
                <Tooltip
                  cursor={{ strokeDasharray: '3 3' }}
                  contentStyle={{
                    backgroundColor: '#0B1628',
                    borderColor: '#1E3250',
                    borderRadius: '8px',
                    fontSize: '12px',
                    color: '#E2E8F0',
                  }}
                />
                <Scatter name="Hourly Pairs" data={scatterData.tempPairs} fill="#F59E0B" fillOpacity={0.65} />
              </ScatterChart>
            </ResponsiveContainer>
          </div>
          <div className="text-[11px] text-slate-500 pt-2 border-t border-slate-800/70">
            Physical context: Cooler nighttime surface temperatures often coincide with shallower boundary layers and thermal inversions that limit vertical mixing.
          </div>
        </article>

        {/* Humidity vs PM2.5 */}
        <article className="rounded-xl bg-[#0C182B] border border-slate-800/80 p-6 flex flex-col justify-between gap-4">
          <div className="space-y-2">
            <div className="flex items-baseline justify-between gap-2">
              <h3 className="text-base font-semibold text-slate-100">
                Humidity vs. PM2.5
              </h3>
              <span className="font-mono tabular-nums text-xs font-semibold text-sky-400 whitespace-nowrap">
                r = {selectedSummary.humidityCorr.r !== null ? selectedSummary.humidityCorr.r.toFixed(3) : 'N/A'} · n = {selectedSummary.humidityCorr.n}
              </span>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              {describeCorrelation(selectedSummary.humidityCorr, 'relative humidity', selectedDataset.city.name)}
            </p>
          </div>

          <div className="h-56 w-full pt-2">
            <ResponsiveContainer width="100%" height="100%">
              <ScatterChart margin={{ top: 8, right: 12, bottom: 16, left: -8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                <XAxis
                  type="number"
                  dataKey="x"
                  name="Humidity"
                  unit="%"
                  stroke="#94A3B8"
                  fontSize={11}
                />
                <YAxis
                  type="number"
                  dataKey="y"
                  name="PM2.5"
                  unit=" µg/m³"
                  stroke="#94A3B8"
                  fontSize={11}
                />
                <Tooltip
                  cursor={{ strokeDasharray: '3 3' }}
                  contentStyle={{
                    backgroundColor: '#0B1628',
                    borderColor: '#1E3250',
                    borderRadius: '8px',
                    fontSize: '12px',
                    color: '#E2E8F0',
                  }}
                />
                <Scatter name="Hourly Pairs" data={scatterData.humidityPairs} fill="#38BDF8" fillOpacity={0.65} />
              </ScatterChart>
            </ResponsiveContainer>
          </div>
          <div className="text-[11px] text-slate-500 pt-2 border-t border-slate-800/70">
            Physical context: Elevated relative humidity can support hygroscopic aerosol growth and secondary particulate formation during stagnant fog/smog episodes.
          </div>
        </article>

        {/* Wind Speed vs PM2.5 */}
        <article className="rounded-xl bg-[#0C182B] border border-slate-800/80 p-6 flex flex-col justify-between gap-4">
          <div className="space-y-2">
            <div className="flex items-baseline justify-between gap-2">
              <h3 className="text-base font-semibold text-slate-100">
                Wind Speed vs. PM2.5
              </h3>
              <span className="font-mono tabular-nums text-xs font-semibold text-teal-400 whitespace-nowrap">
                r = {selectedSummary.windCorr.r !== null ? selectedSummary.windCorr.r.toFixed(3) : 'N/A'} · n = {selectedSummary.windCorr.n}
              </span>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              {describeCorrelation(selectedSummary.windCorr, '10m wind speed', selectedDataset.city.name)}
            </p>
          </div>

          <div className="h-56 w-full pt-2">
            <ResponsiveContainer width="100%" height="100%">
              <ScatterChart margin={{ top: 8, right: 12, bottom: 16, left: -8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                <XAxis
                  type="number"
                  dataKey="x"
                  name="Wind Speed"
                  unit=" km/h"
                  stroke="#94A3B8"
                  fontSize={11}
                />
                <YAxis
                  type="number"
                  dataKey="y"
                  name="PM2.5"
                  unit=" µg/m³"
                  stroke="#94A3B8"
                  fontSize={11}
                />
                <Tooltip
                  cursor={{ strokeDasharray: '3 3' }}
                  contentStyle={{
                    backgroundColor: '#0B1628',
                    borderColor: '#1E3250',
                    borderRadius: '8px',
                    fontSize: '12px',
                    color: '#E2E8F0',
                  }}
                />
                <Scatter name="Hourly Pairs" data={scatterData.windPairs} fill="#14B8A6" fillOpacity={0.65} />
              </ScatterChart>
            </ResponsiveContainer>
          </div>
          <div className="text-[11px] text-slate-500 pt-2 border-t border-slate-800/70">
            Physical context: Stronger horizontal surface winds generally aid advection and dilution of urban emissions, whereas calm winds favor accumulation.
          </div>
        </article>
      </section>

      {/* Inter-City Comparative Statistical Table */}
      <section className="rounded-xl bg-[#0C182B] border border-slate-800/80 overflow-hidden">
        <div className="p-6 border-b border-slate-800/80">
          <h3 className="text-base font-semibold text-slate-100">
            Cross-City Statistical Comparison (Past {bundle.pastDays} Days)
          </h3>
          <p className="text-xs text-slate-400 mt-1">
            Aggregated hourly statistics and Pearson correlation coefficients (r) computed strictly from non-null retrieved values.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-800/80 text-xs text-slate-400 bg-[#0A1424]">
                <th className="py-3.5 px-6 font-medium">City</th>
                <th className="py-3.5 px-4 font-medium text-right">Mean PM2.5</th>
                <th className="py-3.5 px-4 font-medium text-right">Peak PM2.5</th>
                <th className="py-3.5 px-4 font-medium text-right">Mean PM10</th>
                <th className="py-3.5 px-4 font-medium text-right">Mean NO₂</th>
                <th className="py-3.5 px-4 font-medium text-right">Hours &gt; WHO 15 µg/m³</th>
                <th className="py-3.5 px-4 font-medium text-right">US AQI &gt; 150</th>
                <th className="py-3.5 px-4 font-medium text-right">Paired Hrs (n)</th>
                <th className="py-3.5 px-6 font-medium text-right">Wind–PM2.5 (r)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {citySummaries.map((s) => (
                <tr key={s.city.id} className="hover:bg-slate-800/25 transition-colors">
                  <td className="py-3.5 px-6 font-medium text-slate-100">{s.city.name}</td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-200">
                    {formatMetric(s.pm25Stats.mean)} µg/m³
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums text-orange-300">
                    {formatMetric(s.pm25Stats.max)} µg/m³
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-200">
                    {formatMetric(s.pm10Stats.mean)} µg/m³
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-200">
                    {formatMetric(s.no2Stats.mean)} µg/m³
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-200">
                    {s.whoExceedPct !== null
                      ? `${s.whoExceedCount}/${s.totalValidHours} (${s.whoExceedPct.toFixed(0)}%)`
                      : 'N/A'}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-200">
                    {s.unhealthyHours} hrs
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-300">
                    {s.windCorr.n}
                  </td>
                  <td className="py-3.5 px-6 text-right font-mono tabular-nums text-teal-300">
                    {s.windCorr.r !== null ? s.windCorr.r.toFixed(3) : 'N/A'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Evidence-Based Synthesis & Hotspot Limitations */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-xl bg-[#0C182B] border border-slate-800/80 p-6 space-y-3">
          <h3 className="text-base font-semibold text-slate-100">
            Data-Derived Comparative Findings
          </h3>
          <ul className="space-y-2.5 text-sm text-slate-300 leading-relaxed list-disc pl-5">
            <li>
              {highestMeanCity && lowestMeanCity ? (
                <>
                  Over the past {bundle.pastDays} days, <span className="text-slate-50 font-medium">{highestMeanCity.city.name}</span> recorded the highest mean PM2.5 at{' '}
                  <span className="font-mono tabular-nums text-teal-300">{formatMetric(highestMeanCity.pm25Stats.mean)} µg/m³</span>, while{' '}
                  <span className="text-slate-50 font-medium">{lowestMeanCity.city.name}</span> recorded the lowest mean among the three cities at{' '}
                  <span className="font-mono tabular-nums text-teal-300">{formatMetric(lowestMeanCity.pm25Stats.mean)} µg/m³</span>.
                </>
              ) : (
                'Inter-city ranking requires valid PM2.5 readings from the upstream Open-Meteo dataset.'
              )}
            </li>
            <li>
              In <span className="text-slate-50 font-medium">{selectedDataset.city.name}</span>, hourly PM2.5 exceeded the WHO 2021 24-hour guideline concentration (15 µg/m³) during{' '}
              <span className="font-mono tabular-nums text-slate-100">
                {selectedSummary.whoExceedPct !== null
                  ? `${selectedSummary.whoExceedPct.toFixed(1)}% (${selectedSummary.whoExceedCount} of ${selectedSummary.totalValidHours} hours)`
                  : 'N/A'}
              </span>
              .
            </li>
            <li>
              Mean surface wind speed in {selectedDataset.city.name} averaged{' '}
              <span className="font-mono tabular-nums text-slate-100">
                {selectedSummary.windStats.mean !== null ? `${formatMetric(selectedSummary.windStats.mean)} km/h` : 'N/A'}
              </span>{' '}
              (max {selectedSummary.windStats.max !== null ? `${formatMetric(selectedSummary.windStats.max)} km/h` : 'N/A'}).
            </li>
          </ul>
        </div>

        <div className="rounded-xl bg-[#0C182B] border border-slate-800/80 p-6 space-y-3">
          <h3 className="text-base font-semibold text-slate-100">
            Potential Pollution Hotspots &amp; Methodological Caution
          </h3>
          <p className="text-sm text-slate-300 leading-relaxed">
            Within this three-city dataset, elevated mean PM2.5 and NO₂ concentrations identify which urban corridor exhibits greater regional atmospheric burden during the sampled window. Lahore and Gujranwala sit along the dense Grand Trunk (GT) Road industrial and vehicular corridor, whereas Faisalabad represents a major textile and agricultural processing hub.
          </p>
          <p className="text-sm text-slate-400 leading-relaxed">
            <span className="text-slate-200 font-medium">Evidence boundary:</span> Because Open-Meteo CAMS operates on a ~40 km regional grid, these values capture synoptic and urban-scale accumulation rather than pinpointing single-neighborhood hotspots (such as individual brick kilns, factories, or traffic intersections). Confirming micro-scale hotspots requires calibrated ground reference monitors.
          </p>
        </div>
      </section>

      <DataAttributionBar
        bundle={bundle}
        dataTypeLabel={`Statistical Analysis Derived from Past ${bundle.pastDays} Days of Open-Meteo Reanalysis`}
      />
    </div>
  );
}
