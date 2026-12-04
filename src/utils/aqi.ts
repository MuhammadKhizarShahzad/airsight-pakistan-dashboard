import type { CityDataset, CityId, HourlyPoint } from '../types/airQuality';

export interface AqiCategory {
  label: string;
  shortLabel: string;
  range: string;
  color: string;
  textClass: string;
  bgSubtleClass: string;
  advisory: string;
}

/**
 * Official US EPA AQI breakpoints (including May 2024 Revised PM2.5 Rule, 89 FR 16202).
 * Each tuple is [C_low, C_high, I_low, I_high].
 */
export type AqiBreakpointRow = readonly [number, number, number, number];

// PM2.5 (24-hour average, µg/m³, truncated to 1 decimal place)
export const US_EPA_PM25_2024_BREAKPOINTS: readonly AqiBreakpointRow[] = [
  [0.0, 9.0, 0, 50],
  [9.1, 35.4, 51, 100],
  [35.5, 55.4, 101, 150],
  [55.5, 125.4, 151, 200],
  [125.5, 225.4, 201, 300],
  [225.5, 325.4, 301, 500],
] as const;

// PM10 (24-hour average, µg/m³, truncated to integer)
export const US_EPA_PM10_BREAKPOINTS: readonly AqiBreakpointRow[] = [
  [0, 54, 0, 50],
  [55, 154, 51, 100],
  [155, 254, 101, 150],
  [255, 354, 151, 200],
  [355, 424, 201, 300],
  [425, 604, 301, 500],
] as const;

// NO2 (1-hour concentration, ppb, truncated to integer; 1 ppb ≈ 1.9125 µg/m³ at 20°C, 1 atm)
export const US_EPA_NO2_1H_PPB_BREAKPOINTS: readonly AqiBreakpointRow[] = [
  [0, 53, 0, 50],
  [54, 100, 51, 100],
  [101, 360, 101, 150],
  [361, 649, 151, 200],
  [650, 1249, 201, 300],
  [1250, 2049, 301, 500],
] as const;

const NO2_UG_PER_PPB_20C = 1.9125;

function interpolateUsAqi(truncatedConc: number, breakpoints: readonly AqiBreakpointRow[]): number | null {
  if (!Number.isFinite(truncatedConc) || truncatedConc < 0) return null;
  for (const [cLo, cHi, iLo, iHi] of breakpoints) {
    if (truncatedConc >= cLo && truncatedConc <= cHi) {
      return Math.round(((iHi - iLo) / (cHi - cLo)) * (truncatedConc - cLo) + iLo);
    }
  }
  // Above upper breakpoint: extrapolate linearly along the Hazardous slope (per US EPA guidance > 500)
  const [cLo, cHi, iLo, iHi] = breakpoints[breakpoints.length - 1];
  return Math.round(((iHi - iLo) / (cHi - cLo)) * (truncatedConc - cLo) + iLo);
}

export function calculatePm25UsAqi(pm25_24hMeanUgM3: number | null): number | null {
  if (pm25_24hMeanUgM3 === null || !Number.isFinite(pm25_24hMeanUgM3) || pm25_24hMeanUgM3 < 0) {
    return null;
  }
  // EPA requires truncating PM2.5 to 0.1 µg/m³ before lookup
  const truncated = Math.floor(pm25_24hMeanUgM3 * 10) / 10;
  return interpolateUsAqi(truncated, US_EPA_PM25_2024_BREAKPOINTS);
}

export function calculatePm10UsAqi(pm10_24hMeanUgM3: number | null): number | null {
  if (pm10_24hMeanUgM3 === null || !Number.isFinite(pm10_24hMeanUgM3) || pm10_24hMeanUgM3 < 0) {
    return null;
  }
  // EPA requires truncating PM10 to integer µg/m³ before lookup
  const truncated = Math.floor(pm10_24hMeanUgM3);
  return interpolateUsAqi(truncated, US_EPA_PM10_BREAKPOINTS);
}

export function calculateNo2UsAqi(no2_1hUgM3: number | null): number | null {
  if (no2_1hUgM3 === null || !Number.isFinite(no2_1hUgM3) || no2_1hUgM3 < 0) {
    return null;
  }
  // Convert µg/m³ to ppb (20°C, 1 atm standard) and truncate to integer ppb
  const ppbTruncated = Math.floor(no2_1hUgM3 / NO2_UG_PER_PPB_20C);
  return interpolateUsAqi(ppbTruncated, US_EPA_NO2_1H_PPB_BREAKPOINTS);
}

export interface UsAqiBreakdown {
  pm25Mean24h: number | null;
  pm10Mean24h: number | null;
  no2Ppb1h: number | null;
  calculatedPm25Aqi: number | null;
  calculatedPm10Aqi: number | null;
  calculatedNo2Aqi: number | null;
  calculatedOverallAqi: number | null;
  dominantPollutant: 'PM2.5' | 'PM10' | 'NO₂' | null;
}

export function computeUsAqiBreakdown(dataset: CityDataset): UsAqiBreakdown {
  const pm25Stats24 = computeStats(dataset.recent24h.map((p) => p.pm25));
  const pm10Stats24 = computeStats(dataset.recent24h.map((p) => p.pm10));

  const pm25Mean24h = pm25Stats24.count >= 12 ? pm25Stats24.mean : null;
  const pm10Mean24h = pm10Stats24.count >= 12 ? pm10Stats24.mean : null;
  const no2Ppb1h =
    dataset.current.no2 !== null && Number.isFinite(dataset.current.no2)
      ? Math.round((dataset.current.no2 / NO2_UG_PER_PPB_20C) * 10) / 10
      : null;

  const calculatedPm25Aqi = calculatePm25UsAqi(pm25Mean24h);
  const calculatedPm10Aqi = calculatePm10UsAqi(pm10Mean24h);
  const calculatedNo2Aqi = calculateNo2UsAqi(dataset.current.no2);

  // Determine dominant pollutant prioritizing Open-Meteo reported sub-indices when available
  const candidates: Array<{ name: 'PM2.5' | 'PM10' | 'NO₂'; value: number }> = [];
  const pm25Sub = dataset.current.usAqiPm25 ?? calculatedPm25Aqi;
  const pm10Sub = dataset.current.usAqiPm10 ?? calculatedPm10Aqi;
  const no2Sub = dataset.current.usAqiNo2 ?? calculatedNo2Aqi;

  if (pm25Sub !== null) candidates.push({ name: 'PM2.5', value: pm25Sub });
  if (pm10Sub !== null) candidates.push({ name: 'PM10', value: pm10Sub });
  if (no2Sub !== null) candidates.push({ name: 'NO₂', value: no2Sub });

  candidates.sort((a, b) => b.value - a.value);
  const dominantPollutant = candidates[0]?.name ?? null;

  const calcVals = [calculatedPm25Aqi, calculatedPm10Aqi, calculatedNo2Aqi].filter(
    (v): v is number => v !== null,
  );
  const calculatedOverallAqi = calcVals.length > 0 ? Math.max(...calcVals) : null;

  return {
    pm25Mean24h,
    pm10Mean24h,
    no2Ppb1h,
    calculatedPm25Aqi,
    calculatedPm10Aqi,
    calculatedNo2Aqi,
    calculatedOverallAqi,
    dominantPollutant,
  };
}

export function getUsAqiCategory(aqi: number | null): AqiCategory {
  if (aqi === null || !Number.isFinite(aqi) || aqi < 0) {
    return {
      label: 'Unavailable',
      shortLabel: 'N/A',
      range: 'N/A',
      color: '#64748B',
      textClass: 'text-slate-400',
      bgSubtleClass: 'bg-slate-800/40',
      advisory: 'US EPA AQI reading is currently unavailable from the upstream source.',
    };
  }
  // Round to nearest integer so category always agrees with displayed integer AQI
  const rounded = Math.round(aqi);

  if (rounded <= 50) {
    return {
      label: 'Good',
      shortLabel: 'Good',
      range: '0–50',
      color: '#10B981',
      textClass: 'text-emerald-400',
      bgSubtleClass: 'bg-emerald-500/10',
      advisory: 'Air quality is satisfactory with minimal expected health risk.',
    };
  }
  if (rounded <= 100) {
    return {
      label: 'Moderate',
      shortLabel: 'Moderate',
      range: '51–100',
      color: '#EAB308',
      textClass: 'text-yellow-400',
      bgSubtleClass: 'bg-yellow-500/10',
      advisory: 'Acceptable overall; unusually sensitive individuals may experience minor symptoms.',
    };
  }
  if (rounded <= 150) {
    return {
      label: 'Unhealthy for Sensitive Groups',
      shortLabel: 'Sensitive Groups',
      range: '101–150',
      color: '#F97316',
      textClass: 'text-orange-400',
      bgSubtleClass: 'bg-orange-500/10',
      advisory: 'Sensitive groups (children, elderly, respiratory patients) should reduce prolonged outdoor exertion.',
    };
  }
  if (rounded <= 200) {
    return {
      label: 'Unhealthy',
      shortLabel: 'Unhealthy',
      range: '151–200',
      color: '#EF4444',
      textClass: 'text-red-400',
      bgSubtleClass: 'bg-red-500/10',
      advisory: 'General population may begin to experience health effects; reduce strenuous outdoor activity.',
    };
  }
  if (rounded <= 300) {
    return {
      label: 'Very Unhealthy',
      shortLabel: 'Very Unhealthy',
      range: '201–300',
      color: '#A855F7',
      textClass: 'text-purple-400',
      bgSubtleClass: 'bg-purple-500/10',
      advisory: 'Health alert: increased risk of respiratory and cardiovascular effects across all groups.',
    };
  }
  return {
    label: 'Hazardous',
    shortLabel: 'Hazardous',
    range: '301+',
    color: '#E11D48',
    textClass: 'text-rose-400',
    bgSubtleClass: 'bg-rose-500/10',
    advisory: 'Emergency-level air pollution; minimize outdoor exposure and use indoor air filtration if available.',
  };
}

export const US_AQI_LEGEND: ReadonlyArray<{
  label: string;
  range: string;
  color: string;
}> = [
  { label: 'Good', range: '0–50', color: '#10B981' },
  { label: 'Moderate', range: '51–100', color: '#EAB308' },
  { label: 'Sensitive Groups', range: '101–150', color: '#F97316' },
  { label: 'Unhealthy', range: '151–200', color: '#EF4444' },
  { label: 'Very Unhealthy', range: '201–300', color: '#A855F7' },
  { label: 'Hazardous', range: '301+', color: '#E11D48' },
];

export const CITY_CHART_COLORS: Record<CityId, string> = {
  lahore: '#14B8A6',     // Teal
  gujranwala: '#38BDF8', // Sky Blue
  faisalabad: '#F59E0B', // Amber
};

export function formatMetric(value: number | null | undefined, decimals = 1): string {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return 'N/A';
  }
  return value.toFixed(decimals);
}

export function formatInteger(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return 'N/A';
  }
  return String(Math.round(value));
}

export function formatCompassDirection(degrees: number | null | undefined): string {
  if (degrees === null || degrees === undefined || !Number.isFinite(degrees)) {
    return 'N/A';
  }
  const directions = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
  const normalized = ((degrees % 360) + 360) % 360;
  const idx = Math.round(normalized / 22.5) % 16;
  return `${directions[idx]} (${Math.round(normalized)}°)`;
}

export function formatHourLabel(isoLocal: string): string {
  if (!isoLocal || isoLocal.length < 16) return isoLocal || 'N/A';
  const monthDay = isoLocal.slice(5, 10);
  const hourMin = isoLocal.slice(11, 16);
  return `${monthDay} ${hourMin}`;
}

export function formatShortTime(isoLocal: string): string {
  if (!isoLocal || isoLocal.length < 16) return isoLocal || 'N/A';
  return isoLocal.slice(11, 16);
}

export function formatDateShort(dateStr: string): string {
  if (!dateStr || dateStr.length < 10) return dateStr || 'N/A';
  const [year, month, day] = dateStr.split('-').map(Number);
  if (!year || !month || !day) return dateStr;
  const d = new Date(Date.UTC(year, month - 1, day));
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
}

export function formatTimestampPKT(isoString: string | null | undefined): string {
  if (!isoString) return 'N/A';
  const parsed = new Date(isoString);
  if (Number.isNaN(parsed.getTime())) {
    return isoString;
  }
  return (
    parsed.toLocaleString('en-PK', {
      timeZone: 'Asia/Karachi',
      year: 'numeric',
      month: 'short',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }) + ' PKT'
  );
}

export interface CorrelationResult {
  r: number | null;
  n: number;
  strength: string;
  direction: 'positive' | 'negative' | 'negligible' | 'insufficient';
}

export function computePearsonCorrelation(
  points: HourlyPoint[],
  xKey: keyof HourlyPoint,
  yKey: keyof HourlyPoint,
): CorrelationResult {
  const pairs: Array<[number, number]> = [];
  for (const pt of points) {
    const x = pt[xKey];
    const y = pt[yKey];
    if (typeof x === 'number' && Number.isFinite(x) && typeof y === 'number' && Number.isFinite(y)) {
      pairs.push([x, y]);
    }
  }

  const n = pairs.length;
  if (n < 10) {
    return { r: null, n, strength: 'Insufficient data', direction: 'insufficient' };
  }

  let sumX = 0;
  let sumY = 0;
  for (const [x, y] of pairs) {
    sumX += x;
    sumY += y;
  }
  const meanX = sumX / n;
  const meanY = sumY / n;

  let num = 0;
  let denX = 0;
  let denY = 0;
  for (const [x, y] of pairs) {
    const dx = x - meanX;
    const dy = y - meanY;
    num += dx * dy;
    denX += dx * dx;
    denY += dy * dy;
  }

  const denominator = Math.sqrt(denX * denY);
  if (denominator === 0) {
    return { r: null, n, strength: 'No variance', direction: 'insufficient' };
  }

  const rawR = Math.max(-1, Math.min(1, num / denominator));
  const absR = Math.abs(rawR);
  let strength = 'Negligible';
  if (absR >= 0.7) strength = 'Strong';
  else if (absR >= 0.4) strength = 'Moderate';
  else if (absR >= 0.2) strength = 'Weak';

  const direction = absR < 0.1 ? 'negligible' : rawR > 0 ? 'positive' : 'negative';

  return {
    r: Math.round(rawR * 1000) / 1000,
    n,
    strength,
    direction,
  };
}

export function computeStats(values: Array<number | null>): {
  mean: number | null;
  min: number | null;
  max: number | null;
  count: number;
} {
  const valid = values.filter((v): v is number => v !== null && Number.isFinite(v));
  if (valid.length === 0) {
    return { mean: null, min: null, max: null, count: 0 };
  }
  const sum = valid.reduce((a, b) => a + b, 0);
  return {
    mean: Math.round((sum / valid.length) * 10) / 10,
    min: Math.round(Math.min(...valid) * 10) / 10,
    max: Math.round(Math.max(...valid) * 10) / 10,
    count: valid.length,
  };
}
