import type { AirQualityBundle } from '../types/airQuality';
import { DataAttributionBar } from './DataAttributionBar';

interface ResearchViewProps {
  bundle: AirQualityBundle | null;
}

const STUDY_CITIES = [
  {
    name: 'Lahore',
    coords: '31.5204° N, 74.3587° E',
    elevation: '217 m',
    context: 'Provincial capital; dense vehicular traffic, urban construction, and regional transboundary winter smog corridor.',
  },
  {
    name: 'Gujranwala',
    coords: '32.1877° N, 74.1945° E',
    elevation: '226 m',
    context: 'Major industrial manufacturing city (ceramics, metallurgy, light industry) along the GT Road corridor surrounded by intensive agriculture.',
  },
  {
    name: 'Faisalabad',
    coords: '31.4504° N, 73.1350° E',
    elevation: '184 m',
    context: 'Pakistan’s largest textile production center located in central Punjab’s flat alluvial agricultural plains.',
  },
];

export function ResearchView({ bundle }: ResearchViewProps) {
  return (
    <div className="space-y-8 max-w-5xl">
      {/* Academic Header */}
      <section className="rounded-xl bg-[#0C182B] border border-slate-800/80 p-6 sm:p-8 space-y-4">
        <div className="text-xs font-mono text-teal-400">
          Academic Research Documentation · AirSight Pakistan
        </div>
        <h2 className="text-2xl sm:text-3xl font-bold text-slate-50 tracking-tight leading-snug">
          AI-Driven Air Pollution Monitoring and Predictive Analysis in Punjab, Pakistan
        </h2>
        <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
          An applied environmental data science study investigating spatio-temporal air quality dynamics, meteorological drivers, and short-term forecasting across three major urban and industrial centers of Punjab: Lahore, Gujranwala, and Faisalabad.
        </p>
      </section>

      {/* Background & Objectives */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <article className="rounded-xl bg-[#0C182B] border border-slate-800/80 p-6 space-y-3">
          <h3 className="text-lg font-semibold text-slate-100">01. Research Background</h3>
          <p className="text-sm text-slate-300 leading-relaxed">
            Urban centers across the Indo-Gangetic Plain in Punjab, Pakistan routinely experience hazardous concentrations of fine particulate matter (PM2.5), coarse particulates (PM10), and nitrogen dioxide (NO₂), particularly during autumn and winter temperature inversions. Combined emissions from vehicular fleets, industrial furnaces, brick kilns, power generation, and seasonal agricultural residue burning interact with stagnant synoptic meteorology to create severe public health burdens.
          </p>
          <p className="text-sm text-slate-400 leading-relaxed">
            Despite high exposure risk, continuous, open, and systematically analyzed air quality intelligence remains fragmented. AirSight Pakistan establishes a transparent, reproducible full-stack research platform to collect, visualize, and analyze atmospheric and meteorological datasets as a foundation for future predictive modeling.
          </p>
        </article>

        <article className="rounded-xl bg-[#0C182B] border border-slate-800/80 p-6 space-y-3">
          <h3 className="text-lg font-semibold text-slate-100">02. Research Objectives</h3>
          <ol className="space-y-2.5 text-sm text-slate-300 list-decimal pl-5 leading-relaxed">
            <li>Investigate air pollution patterns across three major Punjab cities: Lahore, Gujranwala, and Faisalabad.</li>
            <li>Analyze temporal and cross-city PM2.5, PM10, and NO₂ concentrations against US EPA AQI and WHO guideline benchmarks.</li>
            <li>Examine the empirical relationship between meteorological conditions (temperature, relative humidity, wind speed, wind direction) and air pollution concentrations.</li>
            <li>Explore short-term 24-hour, 48-hour, and 72-hour air-quality forecasting using operational atmospheric composition models.</li>
            <li>Establish a clean, documented data engineering foundation for future machine-learning-based air quality prediction.</li>
          </ol>
        </article>
      </section>

      {/* Research Questions */}
      <section className="rounded-xl bg-[#0C182B] border border-slate-800/80 p-6 space-y-3">
        <h3 className="text-lg font-semibold text-slate-100">03. Core Research Questions</h3>
        <ul className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1 text-sm text-slate-300 leading-relaxed">
          <li className="pt-3 border-t border-slate-800/70">
            How do current and multi-week PM2.5, PM10, and NO₂ concentrations vary across Lahore, Gujranwala, and Faisalabad?
          </li>
          <li className="pt-3 border-t border-slate-800/70">
            What statistical associations exist between hourly wind speed, temperature, relative humidity, and particulate accumulation in each city?
          </li>
          <li className="pt-3 border-t border-slate-800/70">
            How effectively do external atmospheric chemical-transport forecasts capture diurnal pollution cycles over 24–72 hour windows?
          </li>
          <li className="pt-3 border-t border-slate-800/70">
            What historical meteorological and lagged pollutant features are best suited for training tree-based ML models in the next research phase?
          </li>
        </ul>
      </section>

      {/* Study Area */}
      <section className="rounded-xl bg-[#0C182B] border border-slate-800/80 overflow-hidden">
        <div className="p-6 border-b border-slate-800/80">
          <h3 className="text-lg font-semibold text-slate-100">04. Study Area</h3>
          <p className="text-sm text-slate-400 mt-1">
            Verified geographic coordinates queried across Punjab Province, Pakistan (Timezone: Asia/Karachi, UTC+5).
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-800/80 bg-[#0A1424] text-xs text-slate-400">
                <th className="py-3 px-6 font-medium">City</th>
                <th className="py-3 px-4 font-medium">Verified Coordinates</th>
                <th className="py-3 px-4 font-medium">Elevation</th>
                <th className="py-3 px-6 font-medium">Urban &amp; Environmental Profile</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {STUDY_CITIES.map((city) => (
                <tr key={city.name}>
                  <td className="py-3.5 px-6 font-medium text-slate-100 whitespace-nowrap">{city.name}</td>
                  <td className="py-3.5 px-4 font-mono tabular-nums text-xs text-teal-300 whitespace-nowrap">
                    {city.coords}
                  </td>
                  <td className="py-3.5 px-4 font-mono tabular-nums text-xs text-slate-300 whitespace-nowrap">
                    {city.elevation}
                  </td>
                  <td className="py-3.5 px-6 text-slate-300 leading-relaxed">{city.context}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Data Sources & Collection/Analysis Methodology */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <article className="rounded-xl bg-[#0C182B] border border-slate-800/80 p-6 space-y-4">
          <h3 className="text-lg font-semibold text-slate-100">05. Data Sources &amp; Collection Methodology</h3>
          <div className="space-y-3 text-sm text-slate-300 leading-relaxed">
            <p>
              <span className="text-slate-100 font-medium">Open-Meteo Air Quality API:</span> Provides hourly and current assimilated atmospheric composition estimates (US EPA AQI, PM2.5, PM10, NO₂, O₃, SO₂, CO) sourced from the ECMWF Copernicus Atmosphere Monitoring Service (CAMS) Global Atmospheric Composition model (~40 km resolution).
            </p>
            <p>
              <span className="text-slate-100 font-medium">Open-Meteo Weather API:</span> Supplies synchronized hourly surface meteorology including 2-meter temperature, 2-meter relative humidity, 10-meter wind speed, 10-meter wind direction, and surface pressure.
            </p>
            <p className="text-slate-400">
              A Node.js / Express backend proxies requests to Open-Meteo using fixed verified coordinates, enforces a 15-minute in-memory TTL cache to prevent upstream overload, aligns air quality and weather timestamps on <span className="font-mono text-xs">Asia/Karachi</span>, and strictly preserves missing API fields as <span className="font-mono text-xs">null</span> (displayed as <span className="font-mono text-xs">N/A</span>) without zero-imputation.
            </p>
          </div>
        </article>

        <article className="rounded-xl bg-[#0C182B] border border-slate-800/80 p-6 space-y-4">
          <h3 className="text-lg font-semibold text-slate-100">06. Data Analysis Methodology</h3>
          <div className="space-y-3 text-sm text-slate-300 leading-relaxed">
            <p>
              <span className="text-slate-100 font-medium">Temporal Aggregation:</span> Hourly assimilated series are separated cleanly at the current model timestamp into historical reanalysis (7, 14, or 30 days) and short-term forecast windows (+24h, +48h, +72h). Daily means and peaks are computed strictly across valid non-null hours.
            </p>
            <p>
              <span className="text-slate-100 font-medium">Guideline &amp; Index Benchmarking:</span> Current and historical air quality is classified using the official US EPA Air Quality Index (0–500 scale) and compared against World Health Organization (WHO 2021) 24-hour guideline limits (PM2.5: 15 µg/m³, PM10: 45 µg/m³, NO₂: 25 µg/m³).
            </p>
            <p>
              <span className="text-slate-100 font-medium">Bivariate Statistical Analysis:</span> Hourly paired weather and PM2.5 vectors are evaluated using Pearson’s product-moment correlation coefficient (<span className="font-mono">r</span>) to quantify linear strength and direction across temperature, humidity, and wind speed.
            </p>
          </div>
        </article>
      </section>

      {/* US EPA AQI Calculation Method & Breakpoints */}
      <section className="rounded-xl bg-[#0C182B] border border-slate-800/80 overflow-hidden">
        <div className="p-6 border-b border-slate-800/80 space-y-2.5">
          <h3 className="text-lg font-semibold text-slate-100">
            US EPA AQI Calculation Method &amp; Pollutant Breakpoints (2024 Revised)
          </h3>
          <p className="text-sm text-slate-300 leading-relaxed">
            AirSight Pakistan reports the official <span className="text-slate-100 font-medium">US EPA Air Quality Index (0–500)</span>, incorporating the May 2024 revised PM2.5 breakpoints (40 CFR Part 58 Appendix G, 89 FR 16202). Each pollutant sub-index is computed via linear interpolation between its lower and upper concentration breakpoints (<span className="font-mono text-xs">C_low, C_high</span>) and index bounds (<span className="font-mono text-xs">I_low, I_high</span>), and overall AQI equals the maximum sub-index across all evaluated pollutants:
          </p>
          <div className="font-mono text-xs text-teal-300 bg-[#07101D] border border-slate-800/80 rounded-lg px-4 py-2.5 overflow-x-auto">
            I_p = round( ((I_high - I_low) / (C_high - C_low)) * (C_p - C_low) + I_low ) &nbsp;|&nbsp; Overall AQI = max(I_PM2.5, I_PM10, I_NO2, ...)
          </div>
          <p className="text-xs text-slate-400 leading-relaxed">
            Truncation &amp; unit rules: PM2.5 (24-hour mean or NowCast, µg/m³) is truncated to 0.1 µg/m³; PM10 (24-hour mean, µg/m³) is truncated to an integer; NO₂ (1-hour µg/m³) is converted to ppb at 20°C / 1 atm (<span className="font-mono">ppb = µg/m³ / 1.9125</span>) and truncated to an integer. Concentrations (<span className="font-mono">µg/m³</span>) and dimensionless AQI values are strictly separated across all views.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-slate-800/80 bg-[#0A1424] text-xs text-slate-400">
                <th className="py-3 px-6 font-medium">US EPA Category</th>
                <th className="py-3 px-4 font-medium">AQI Range</th>
                <th className="py-3 px-4 font-medium">PM2.5 (24h, µg/m³)</th>
                <th className="py-3 px-4 font-medium">PM10 (24h, µg/m³)</th>
                <th className="py-3 px-6 font-medium">NO₂ (1h, ppb)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 font-mono tabular-nums">
              <tr>
                <td className="py-2.5 px-6 font-sans text-emerald-400 font-medium">Good</td>
                <td className="py-2.5 px-4 text-slate-200">0–50</td>
                <td className="py-2.5 px-4 text-slate-300">0.0 – 9.0</td>
                <td className="py-2.5 px-4 text-slate-300">0 – 54</td>
                <td className="py-2.5 px-6 text-slate-300">0 – 53</td>
              </tr>
              <tr>
                <td className="py-2.5 px-6 font-sans text-yellow-400 font-medium">Moderate</td>
                <td className="py-2.5 px-4 text-slate-200">51–100</td>
                <td className="py-2.5 px-4 text-slate-300">9.1 – 35.4</td>
                <td className="py-2.5 px-4 text-slate-300">55 – 154</td>
                <td className="py-2.5 px-6 text-slate-300">54 – 100</td>
              </tr>
              <tr>
                <td className="py-2.5 px-6 font-sans text-orange-400 font-medium">Unhealthy for Sensitive Groups</td>
                <td className="py-2.5 px-4 text-slate-200">101–150</td>
                <td className="py-2.5 px-4 text-slate-300">35.5 – 55.4</td>
                <td className="py-2.5 px-4 text-slate-300">155 – 254</td>
                <td className="py-2.5 px-6 text-slate-300">101 – 360</td>
              </tr>
              <tr>
                <td className="py-2.5 px-6 font-sans text-red-400 font-medium">Unhealthy</td>
                <td className="py-2.5 px-4 text-slate-200">151–200</td>
                <td className="py-2.5 px-4 text-slate-300">55.5 – 125.4</td>
                <td className="py-2.5 px-4 text-slate-300">255 – 354</td>
                <td className="py-2.5 px-6 text-slate-300">361 – 649</td>
              </tr>
              <tr>
                <td className="py-2.5 px-6 font-sans text-purple-400 font-medium">Very Unhealthy</td>
                <td className="py-2.5 px-4 text-slate-200">201–300</td>
                <td className="py-2.5 px-4 text-slate-300">125.5 – 225.4</td>
                <td className="py-2.5 px-4 text-slate-300">355 – 424</td>
                <td className="py-2.5 px-6 text-slate-300">650 – 1249</td>
              </tr>
              <tr>
                <td className="py-2.5 px-6 font-sans text-rose-400 font-medium">Hazardous</td>
                <td className="py-2.5 px-4 text-slate-200">301–500+</td>
                <td className="py-2.5 px-4 text-slate-300">225.5 – 325.4+</td>
                <td className="py-2.5 px-4 text-slate-300">425 – 604+</td>
                <td className="py-2.5 px-6 text-slate-300">1250 – 2049+</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* Future Machine Learning Pipeline */}
      <section className="rounded-xl bg-[#0C182B] border border-slate-800/80 p-6 space-y-4">
        <h3 className="text-lg font-semibold text-slate-100">
          07. Future Machine Learning Forecasting Phase (Phase 2)
        </h3>
        <p className="text-sm text-slate-300 leading-relaxed">
          To maintain strict scientific honesty, this initial MVP does not simulate or deploy a fake machine-learning model; all live forecasts are explicitly labeled as external ECMWF CAMS atmospheric model outputs. Once sufficient multi-seasonal historical observations are archived, Phase 2 will implement a dedicated Python machine-learning pipeline using <span className="text-slate-100 font-medium">Python, Pandas, and Scikit-learn</span>.
        </p>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 pt-3 border-t border-slate-800/70 text-sm">
          <div>
            <div className="text-xs font-semibold text-teal-400">Planned Model Architectures</div>
            <ul className="mt-2 space-y-1 text-slate-300 list-disc pl-4">
              <li>Random Forest Regressor</li>
              <li>XGBoost Regressor</li>
              <li>LightGBM Regressor</li>
            </ul>
          </div>
          <div>
            <div className="text-xs font-semibold text-sky-400">Validation &amp; Error Metrics</div>
            <ul className="mt-2 space-y-1 text-slate-300 list-disc pl-4">
              <li>Mean Absolute Error (MAE)</li>
              <li>Root Mean Squared Error (RMSE)</li>
              <li>Coefficient of Determination (R²)</li>
            </ul>
          </div>
          <div>
            <div className="text-xs font-semibold text-amber-400">Feature Engineering Plan</div>
            <ul className="mt-2 space-y-1 text-slate-300 list-disc pl-4">
              <li>Lagged PM2.5 / PM10 / NO₂ (t-1h to t-24h)</li>
              <li>Surface temperature, humidity, wind vector</li>
              <li>Cyclical diurnal &amp; seasonal encodings</li>
            </ul>
          </div>
        </div>
      </section>

      {/* Environmental Significance, Limitations, Future Research */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <article className="rounded-xl bg-[#0C182B] border border-slate-800/80 p-6 space-y-2.5">
          <h3 className="text-base font-semibold text-slate-100">08. Environmental Significance</h3>
          <p className="text-sm text-slate-300 leading-relaxed">
            Accessible air-quality monitoring supports public health awareness, urban environmental planning, and evidence-based smog mitigation across Punjab—a region home to tens of millions of residents exposed to chronic particulate pollution.
          </p>
        </article>

        <article className="rounded-xl bg-[#0C182B] border border-slate-800/80 p-6 space-y-2.5">
          <h3 className="text-base font-semibold text-slate-100">09. Key Limitations</h3>
          <ul className="text-sm text-slate-300 space-y-1.5 list-disc pl-4 leading-relaxed">
            <li>CAMS ~40 km grid averages smooth out sharp street-level pollution spikes.</li>
            <li>No direct local EPD Punjab reference sensor calibration is ingested in this MVP.</li>
            <li>Bivariate correlation cannot isolate confounding emission cycles from weather effects.</li>
          </ul>
        </article>

        <article className="rounded-xl bg-[#0C182B] border border-slate-800/80 p-6 space-y-2.5">
          <h3 className="text-base font-semibold text-slate-100">10. Future Research Directions</h3>
          <ul className="text-sm text-slate-300 space-y-1.5 list-disc pl-4 leading-relaxed">
            <li>Integrate verified ground-station feeds (OpenAQ / EPD Punjab) to bias-correct CAMS grids.</li>
            <li>Incorporate Sentinel-5P satellite NO₂/aerosol optical depth layers.</li>
            <li>Train and benchmark city-specific Random Forest, XGBoost, and LightGBM forecasting models.</li>
          </ul>
        </article>
      </section>

      {bundle && (
        <DataAttributionBar
          bundle={bundle}
          dataTypeLabel="Research & Methodology Reference — AirSight Pakistan MVP"
        />
      )}
    </div>
  );
}
