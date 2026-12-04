export type CityId = 'lahore' | 'gujranwala' | 'faisalabad';

export type NavSection =
  | 'overview'
  | 'monitoring'
  | 'historical'
  | 'forecast'
  | 'map'
  | 'insights'
  | 'research';

export interface CityInfo {
  id: CityId;
  name: string;
  province: string;
  latitude: number;
  longitude: number;
  elevationM: number;
  profile: string;
}

export interface HourlyPoint {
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

export interface DailySummary {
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

export interface CityCurrentReading {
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
}

export interface CityDataset {
  city: CityInfo;
  modelGrid: {
    airQualityLat: number | null;
    airQualityLon: number | null;
    weatherLat: number | null;
    weatherLon: number | null;
    elevationM: number | null;
  };
  current: CityCurrentReading;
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

export interface DataSourceMeta {
  name: string;
  endpoint: string;
  dataType: string;
  resolutionNote: string;
}

export interface AirQualityBundle {
  fetchedAt: string;
  cached: boolean;
  staleFallback: boolean;
  pastDays: number;
  timezone: string;
  aqiScale: string;
  sources: {
    airQuality: DataSourceMeta;
    weather: DataSourceMeta;
  };
  cities: CityDataset[];
}
