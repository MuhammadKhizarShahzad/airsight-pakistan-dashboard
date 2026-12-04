import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;
const AIR_QUALITY_BASE_URL = 'https://air-quality-api.open-meteo.com/v1/air-quality';
const WEATHER_BASE_URL = 'https://api.open-meteo.com/v1/forecast';
const TIMEZONE = 'Asia/Karachi';

const CACHE_TTL_MS = 15 * 60 * 1000; // 15 minutes
const REFRESH_COOLDOWN_MS = 15 * 1000; // 15 seconds

interface CityConfig {
  id: 'lahore' | 'gujranwala' | 'faisalabad';
  name: string;
  province: string;
  latitude: number;
  longitude: number;
  elevationM: number;
  profile: string;
}

const CITIES: readonly CityConfig[] = [
  {
    id: 'lahore',
    name: 'Lahore',
    province: 'Punjab',
    latitude: 31.5204,
    longitude: 74.3587,
    elevationM: 217,
    profile: 'Provincial capital and dense metropolitan transport & urban corridor',
  },
  {
    id: 'gujranwala',
    name: 'Gujranwala',
    province: 'Punjab',
    latitude: 32.1877,
    longitude: 74.1945,
    elevationM: 226,
    profile: 'Major manufacturing, ceramics, metallurgy, and agricultural peri-urban hub',
  },
  {
    id: 'faisalabad',
    name: 'Faisalabad',
    province: 'Punjab',
    latitude: 31.4504,
    longitude: 73.135,
    elevationM: 184,
    profile: 'Textile industrial center and agricultural basin in central Punjab',
  },
] as const;

const ALLOWED_DAYS = new Set([7, 14, 30]);

interface HourlyPoint {
  time: string;
  usAqi: number | null;
  usAqiPm25: number | null;
  usAqiPm10: number | null;
  usAqiNo2: number | null;
  pm25: number | null;
  pm10: number | null;
  no2: number | null;
  ozone: number | null;
  temperature: number | null;
  humidity: number | null;
  windSpeed: number | null;
  windDirection: number | null;
}

interface DailySummary {
  date: string;
  pm25Mean: number | null;
  pm25Max: number | null;
  pm10Mean: number | null;
  pm10Max: number | null;
  no2Mean: number | null;
  usAqiMean: number | null;
  usAqiMax: number | null;
  temperatureMean: number | null;
  humidityMean: number | null;
  windSpeedMean: number | null;
  sampleCount: number;
}

interface CityDataset {
  city: CityConfig;
  modelGrid: {
    airQualityLat: number | null;
    airQualityLon: number | null;
    weatherLat: number | null;
    weatherLon: number | null;
    elevationM: number | null;
  };
  current: {
    time: string | null;
    weatherTime: string | null;
    usAqi: number | null;
    usAqiPm25: number | null;
    usAqiPm10: number | null;
    usAqiNo2: number | null;
    pm25: number | null;
    pm10: number | null;
    no2: number | null;
    ozone: number | null;
    co: number | null;
    so2: number | null;
    temperature: number | null;
    humidity: number | null;
    windSpeed: number | null;
    windDirection: number | null;
    surfacePressure: number | null;
  };
  recent24h: HourlyPoint[];
  historicalHourly: HourlyPoint[];
  historicalDaily: DailySummary[];
  excludedPartialDay: { date: string; sampleCount: number } | null;
  forecast72h: HourlyPoint[];
  units: {
    usAqi: string;
    pm25: string;
    pm10: string;
    no2: string;
    ozone: string;
    co: string;
    so2: string;
    temperature: string;
    humidity: string;
    windSpeed: string;
    windDirection: string;
    surfacePressure: string;
  };
  error: string | null;
}

interface BundlePayload {
  fetchedAt: string;
  cached: boolean;
  staleFallback: boolean;
  pastDays: number;
  timezone: string;
  aqiScale: string;
  sources: {
    airQuality: {
      name: string;
      endpoint: string;
      dataType: string;
      resolutionNote: string;
    };
    weather: {
      name: string;
      endpoint: string;
      dataType: string;
      resolutionNote: string;
    };
  };
  cities: CityDataset[];
}

interface CacheEntry {
  timestamp: number;
  data: BundlePayload;
}

const datasetCache = new Map<number, CacheEntry>();
let lastManualRefreshAt = 0;

function toNullableNumber(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value;
  }
  return null;
}

function toUnitString(value: unknown, fallback: string): string {
  return typeof value === 'string' && value.trim().length > 0 ? value : fallback;
}

function roundOrNull(value: number | null, decimals = 1): number | null {
  if (value === null || !Number.isFinite(value)) return null;
  const factor = Math.pow(10, decimals);
  return Math.round(value * factor) / factor;
}

function meanOf(values: Array<number | null>): number | null {
  const valid = values.filter((v): v is number => v !== null && Number.isFinite(v));
  if (valid.length === 0) return null;
  const sum = valid.reduce((acc, v) => acc + v, 0);
  return roundOrNull(sum / valid.length, 1);
}

function maxOf(values: Array<number | null>): number | null {
  const valid = values.filter((v): v is number => v !== null && Number.isFinite(v));
  if (valid.length === 0) return null;
  return roundOrNull(Math.max(...valid), 1);
}

async function fetchJsonWithTimeout(url: string, timeoutMs = 15000): Promise<Record<string, unknown>> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, {
      signal: controller.signal,
      headers: {
        Accept: 'application/json',
        'User-Agent': 'AirSight-Pakistan-Research-Dashboard/1.0',
      },
    });
    if (!response.ok) {
      throw new Error(`Upstream API responded with status ${response.status}`);
    }
    return (await response.json()) as Record<string, unknown>;
  } finally {
    clearTimeout(timer);
  }
}

async function fetchCityDataset(city: CityConfig, pastDays: number): Promise<CityDataset> {
  const aqParams = new URLSearchParams({
    latitude: String(city.latitude),
    longitude: String(city.longitude),
    current:
      'us_aqi,us_aqi_pm2_5,us_aqi_pm10,us_aqi_nitrogen_dioxide,pm2_5,pm10,nitrogen_dioxide,ozone,carbon_monoxide,sulphur_dioxide',
    hourly: 'us_aqi,us_aqi_pm2_5,us_aqi_pm10,us_aqi_nitrogen_dioxide,pm2_5,pm10,nitrogen_dioxide,ozone',
    timezone: TIMEZONE,
    past_days: String(pastDays),
    forecast_days: '4',
  });

  const weatherParams = new URLSearchParams({
    latitude: String(city.latitude),
    longitude: String(city.longitude),
    current: 'temperature_2m,relative_humidity_2m,wind_speed_10m,wind_direction_10m,surface_pressure',
    hourly: 'temperature_2m,relative_humidity_2m,wind_speed_10m,wind_direction_10m',
    timezone: TIMEZONE,
    past_days: String(pastDays),
    forecast_days: '4',
  });

  const [aqRaw, weatherRaw] = await Promise.all([
    fetchJsonWithTimeout(`${AIR_QUALITY_BASE_URL}?${aqParams.toString()}`),
    fetchJsonWithTimeout(`${WEATHER_BASE_URL}?${weatherParams.toString()}`),
  ]);

  const aqCurrent = (aqRaw.current ?? {}) as Record<string, unknown>;
  const weatherCurrent = (weatherRaw.current ?? {}) as Record<string, unknown>;
  const aqUnits = (aqRaw.current_units ?? {}) as Record<string, unknown>;
  const weatherUnits = (weatherRaw.current_units ?? {}) as Record<string, unknown>;
  const aqHourly = (aqRaw.hourly ?? {}) as Record<string, unknown[]>;
  const weatherHourly = (weatherRaw.hourly ?? {}) as Record<string, unknown[]>;

  const aqTimes = Array.isArray(aqHourly.time) ? (aqHourly.time as string[]) : [];
  const weatherTimes = Array.isArray(weatherHourly.time) ? (weatherHourly.time as string[]) : [];

  const weatherByTime = new Map<
    string,
    {
      temperature: number | null;
      humidity: number | null;
      windSpeed: number | null;
      windDirection: number | null;
    }
  >();

  for (let i = 0; i < weatherTimes.length; i++) {
    const t = weatherTimes[i];
    if (typeof t !== 'string' || weatherByTime.has(t)) continue;
    weatherByTime.set(t, {
      temperature: toNullableNumber(weatherHourly.temperature_2m?.[i]),
      humidity: toNullableNumber(weatherHourly.relative_humidity_2m?.[i]),
      windSpeed: toNullableNumber(weatherHourly.wind_speed_10m?.[i]),
      windDirection: toNullableNumber(weatherHourly.wind_direction_10m?.[i]),
    });
  }

  // Deduplicate timestamps defensively and enforce chronological order
  const seenTimes = new Set<string>();
  const combinedHourly: HourlyPoint[] = [];
  for (let idx = 0; idx < aqTimes.length; idx++) {
    const time = aqTimes[idx];
    if (typeof time !== 'string' || seenTimes.has(time)) continue;
    seenTimes.add(time);
    const w = weatherByTime.get(time);
    combinedHourly.push({
      time,
      usAqi: toNullableNumber(aqHourly.us_aqi?.[idx]),
      usAqiPm25: toNullableNumber(aqHourly.us_aqi_pm2_5?.[idx]),
      usAqiPm10: toNullableNumber(aqHourly.us_aqi_pm10?.[idx]),
      usAqiNo2: toNullableNumber(aqHourly.us_aqi_nitrogen_dioxide?.[idx]),
      pm25: toNullableNumber(aqHourly.pm2_5?.[idx]),
      pm10: toNullableNumber(aqHourly.pm10?.[idx]),
      no2: toNullableNumber(aqHourly.nitrogen_dioxide?.[idx]),
      ozone: toNullableNumber(aqHourly.ozone?.[idx]),
      temperature: w ? w.temperature : null,
      humidity: w ? w.humidity : null,
      windSpeed: w ? w.windSpeed : null,
      windDirection: w ? w.windDirection : null,
    });
  }
  combinedHourly.sort((a, b) => a.time.localeCompare(b.time));

  const aqTimeStr = typeof aqCurrent.time === 'string' ? aqCurrent.time : null;
  const weatherTimeStr = typeof weatherCurrent.time === 'string' ? weatherCurrent.time : null;
  const currentTimeStr = aqTimeStr ?? weatherTimeStr;

  // Separate historical/current analysis from future forecasts at current hour
  let currentIdx = combinedHourly.length - 1;
  if (currentTimeStr) {
    const currentHourPrefix = currentTimeStr.slice(0, 13); // YYYY-MM-DDTHH
    const exactOrFloorIdx = combinedHourly.findIndex((p) => p.time.slice(0, 13) >= currentHourPrefix);
    if (exactOrFloorIdx !== -1) {
      currentIdx = exactOrFloorIdx;
    }
  }

  const historicalHourly = combinedHourly.slice(0, currentIdx + 1);
  const recent24h = historicalHourly.slice(-24);
  const forecast72h = combinedHourly.slice(currentIdx + 1, currentIdx + 73);

  // Aggregate daily summaries; exclude incomplete trailing partial calendar days (< 18h)
  // so single-hour nocturnal peaks do not distort 24-hour daily means
  const byDate = new Map<string, HourlyPoint[]>();
  for (const pt of historicalHourly) {
    const dateKey = pt.time.slice(0, 10);
    const list = byDate.get(dateKey);
    if (list) {
      list.push(pt);
    } else {
      byDate.set(dateKey, [pt]);
    }
  }

  const sortedDates = Array.from(byDate.entries()).sort(([a], [b]) => a.localeCompare(b));
  let excludedPartialDay: { date: string; sampleCount: number } | null = null;

  const completeDaily: DailySummary[] = [];
  for (let i = 0; i < sortedDates.length; i++) {
    const [date, points] = sortedDates[i];
    const isLatestDate = i === sortedDates.length - 1;
    if (isLatestDate && points.length < 18) {
      excludedPartialDay = { date, sampleCount: points.length };
      continue;
    }
    completeDaily.push({
      date,
      pm25Mean: meanOf(points.map((p) => p.pm25)),
      pm25Max: maxOf(points.map((p) => p.pm25)),
      pm10Mean: meanOf(points.map((p) => p.pm10)),
      pm10Max: maxOf(points.map((p) => p.pm10)),
      no2Mean: meanOf(points.map((p) => p.no2)),
      usAqiMean: meanOf(points.map((p) => p.usAqi)),
      usAqiMax: maxOf(points.map((p) => p.usAqi)),
      temperatureMean: meanOf(points.map((p) => p.temperature)),
      humidityMean: meanOf(points.map((p) => p.humidity)),
      windSpeedMean: meanOf(points.map((p) => p.windSpeed)),
      sampleCount: points.length,
    });
  }

  // Keep exactly the requested pastDays complete calendar days
  const historicalDaily = completeDaily.slice(-pastDays);

  return {
    city,
    modelGrid: {
      airQualityLat: toNullableNumber(aqRaw.latitude),
      airQualityLon: toNullableNumber(aqRaw.longitude),
      weatherLat: toNullableNumber(weatherRaw.latitude),
      weatherLon: toNullableNumber(weatherRaw.longitude),
      elevationM: toNullableNumber(aqRaw.elevation) ?? toNullableNumber(weatherRaw.elevation),
    },
    current: {
      time: aqTimeStr,
      weatherTime: weatherTimeStr,
      usAqi: toNullableNumber(aqCurrent.us_aqi),
      usAqiPm25: toNullableNumber(aqCurrent.us_aqi_pm2_5),
      usAqiPm10: toNullableNumber(aqCurrent.us_aqi_pm10),
      usAqiNo2: toNullableNumber(aqCurrent.us_aqi_nitrogen_dioxide),
      pm25: toNullableNumber(aqCurrent.pm2_5),
      pm10: toNullableNumber(aqCurrent.pm10),
      no2: toNullableNumber(aqCurrent.nitrogen_dioxide),
      ozone: toNullableNumber(aqCurrent.ozone),
      co: toNullableNumber(aqCurrent.carbon_monoxide),
      so2: toNullableNumber(aqCurrent.sulphur_dioxide),
      temperature: toNullableNumber(weatherCurrent.temperature_2m),
      humidity: toNullableNumber(weatherCurrent.relative_humidity_2m),
      windSpeed: toNullableNumber(weatherCurrent.wind_speed_10m),
      windDirection: toNullableNumber(weatherCurrent.wind_direction_10m),
      surfacePressure: toNullableNumber(weatherCurrent.surface_pressure),
    },
    recent24h,
    historicalHourly,
    historicalDaily,
    excludedPartialDay,
    forecast72h,
    units: {
      usAqi: toUnitString(aqUnits.us_aqi, 'USAQI'),
      pm25: toUnitString(aqUnits.pm2_5, 'µg/m³'),
      pm10: toUnitString(aqUnits.pm10, 'µg/m³'),
      no2: toUnitString(aqUnits.nitrogen_dioxide, 'µg/m³'),
      ozone: toUnitString(aqUnits.ozone, 'µg/m³'),
      co: toUnitString(aqUnits.carbon_monoxide, 'µg/m³'),
      so2: toUnitString(aqUnits.sulphur_dioxide, 'µg/m³'),
      temperature: toUnitString(weatherUnits.temperature_2m, '°C'),
      humidity: toUnitString(weatherUnits.relative_humidity_2m, '%'),
      windSpeed: toUnitString(weatherUnits.wind_speed_10m, 'km/h'),
      windDirection: toUnitString(weatherUnits.wind_direction_10m, '°'),
      surfacePressure: toUnitString(weatherUnits.surface_pressure, 'hPa'),
    },
    error: null,
  };
}

async function getBundle(pastDays: number, forceRefresh = false): Promise<BundlePayload> {
  const existing = datasetCache.get(pastDays);
  const now = Date.now();

  if (!forceRefresh && existing && now - existing.timestamp < CACHE_TTL_MS) {
    return {
      ...existing.data,
      cached: true,
      staleFallback: false,
    };
  }

  try {
    const cityResults = await Promise.all(
      CITIES.map(async (city) => {
        try {
          return await fetchCityDataset(city, pastDays);
        } catch (err) {
          const message = err instanceof Error ? err.message : 'Failed to fetch city dataset';
          return {
            city,
            modelGrid: {
              airQualityLat: null,
              airQualityLon: null,
              weatherLat: null,
              weatherLon: null,
              elevationM: null,
            },
            current: {
              time: null,
              weatherTime: null,
              usAqi: null,
              usAqiPm25: null,
              usAqiPm10: null,
              usAqiNo2: null,
              pm25: null,
              pm10: null,
              no2: null,
              ozone: null,
              co: null,
              so2: null,
              temperature: null,
              humidity: null,
              windSpeed: null,
              windDirection: null,
              surfacePressure: null,
            },
            recent24h: [],
            historicalHourly: [],
            historicalDaily: [],
            excludedPartialDay: null,
            forecast72h: [],
            units: {
              usAqi: 'USAQI',
              pm25: 'µg/m³',
              pm10: 'µg/m³',
              no2: 'µg/m³',
              ozone: 'µg/m³',
              co: 'µg/m³',
              so2: 'µg/m³',
              temperature: '°C',
              humidity: '%',
              windSpeed: 'km/h',
              windDirection: '°',
              surfacePressure: 'hPa',
            },
            error: message,
          } satisfies CityDataset;
        }
      }),
    );

    const allFailed = cityResults.every((c) => c.error !== null);
    if (allFailed) {
      if (existing) {
        return {
          ...existing.data,
          cached: true,
          staleFallback: true,
        };
      }
      throw new Error(cityResults[0]?.error ?? 'Unable to retrieve Open-Meteo data');
    }

    const payload: BundlePayload = {
      fetchedAt: new Date().toISOString(),
      cached: false,
      staleFallback: false,
      pastDays,
      timezone: TIMEZONE,
      aqiScale: 'US EPA AQI (2024 Revised, 0–500)',
      sources: {
        airQuality: {
          name: 'Open-Meteo Air Quality API (CAMS Global Atmospheric Composition)',
          endpoint: AIR_QUALITY_BASE_URL,
          dataType: 'Assimilated atmospheric chemical-transport model analysis & forecast (not direct street-level ground monitors)',
          resolutionNote: '~40 km global grid (ECMWF CAMS)',
        },
        weather: {
          name: 'Open-Meteo Weather Forecast API',
          endpoint: WEATHER_BASE_URL,
          dataType: 'Numerical weather prediction & meteorological reanalysis',
          resolutionNote: 'Hourly surface meteorology at verified city coordinates',
        },
      },
      cities: cityResults,
    };

    datasetCache.set(pastDays, { timestamp: now, data: payload });
    return payload;
  } catch (error) {
    if (existing) {
      return {
        ...existing.data,
        cached: true,
        staleFallback: true,
      };
    }
    throw error;
  }
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '16kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'AirSight Pakistan API', timestamp: new Date().toISOString() });
  });

  app.get('/api/air-quality/bundle', async (req, res) => {
    const rawDays = req.query.days;
    let days = 14;
    if (typeof rawDays === 'string' && rawDays.trim() !== '') {
      const parsed = Number.parseInt(rawDays, 10);
      if (!ALLOWED_DAYS.has(parsed)) {
        res.status(400).json({ error: 'Invalid days parameter. Allowed values are 7, 14, or 30.' });
        return;
      }
      days = parsed;
    }

    try {
      const bundle = await getBundle(days, false);
      res.setHeader('Cache-Control', 'public, max-age=300');
      res.json(bundle);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to fetch air quality data';
      res.status(502).json({
        error: 'Unable to retrieve live data from Open-Meteo APIs.',
        detail: message,
      });
    }
  });

  app.post('/api/air-quality/refresh', async (req, res) => {
    const now = Date.now();
    const rawDays = req.body?.days;
    const days = typeof rawDays === 'number' && ALLOWED_DAYS.has(rawDays) ? rawDays : 14;

    if (now - lastManualRefreshAt < REFRESH_COOLDOWN_MS) {
      const existing = datasetCache.get(days);
      if (existing) {
        res.json({ ...existing.data, cached: true, staleFallback: false });
        return;
      }
    }

    lastManualRefreshAt = now;
    // Clear all historical window caches so switching 7/14/30 days stays synchronized
    datasetCache.clear();
    try {
      const bundle = await getBundle(days, true);
      res.json(bundle);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Refresh failed';
      res.status(502).json({
        error: 'Failed to refresh data from Open-Meteo APIs.',
        detail: message,
      });
    }
  });

  app.get('/api/air-quality/city/:cityId', async (req, res) => {
    const { cityId } = req.params;
    const validIds = new Set(['lahore', 'gujranwala', 'faisalabad']);
    if (!validIds.has(cityId)) {
      res.status(400).json({ error: 'Unsupported city. Allowed cities: lahore, gujranwala, faisalabad.' });
      return;
    }

    try {
      const bundle = await getBundle(14, false);
      const match = bundle.cities.find((c) => c.city.id === cityId);
      if (!match) {
        res.status(404).json({ error: 'City dataset not found.' });
        return;
      }
      res.json({
        fetchedAt: bundle.fetchedAt,
        cached: bundle.cached,
        timezone: bundle.timezone,
        aqiScale: bundle.aqiScale,
        sources: bundle.sources,
        dataset: match,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to retrieve city data';
      res.status(502).json({ error: 'Upstream Open-Meteo error.', detail: message });
    }
  });

  const isProd = process.env.NODE_ENV === 'production';
  const distPath = path.resolve(__dirname, 'dist');

  if (!isProd || !fs.existsSync(distPath)) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`AirSight Pakistan server running at http://localhost:${PORT}`);
  });
}

startServer();
