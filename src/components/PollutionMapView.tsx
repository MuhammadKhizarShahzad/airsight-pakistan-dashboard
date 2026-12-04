import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { ArrowRight, Info, Layers } from 'lucide-react';
import type { AirQualityBundle, CityDataset, CityId } from '../types/airQuality';
import {
  formatCompassDirection,
  formatInteger,
  formatMetric,
  getUsAqiCategory,
  US_AQI_LEGEND,
} from '../utils/aqi';
import { DataAttributionBar } from './DataAttributionBar';

interface PollutionMapViewProps {
  bundle: AirQualityBundle;
  selectedCityId: CityId;
  onSelectCity: (cityId: CityId) => void;
  onOpenCityMonitoring: (cityId: CityId) => void;
}

type BasemapMode = 'dark' | 'osm';

function createSafePopupElement(dataset: CityDataset): HTMLElement {
  const { city, current } = dataset;
  const cat = getUsAqiCategory(current.usAqi);

  const container = document.createElement('div');
  container.style.minWidth = '210px';
  container.style.fontFamily = 'DM Sans, sans-serif';

  const header = document.createElement('div');
  header.style.display = 'flex';
  header.style.justifyContent = 'space-between';
  header.style.alignItems = 'baseline';
  header.style.gap = '12px';
  header.style.marginBottom = '8px';

  const title = document.createElement('strong');
  title.textContent = city.name;
  title.style.fontSize = '15px';
  title.style.color = '#F8FAFC';

  const aqiSpan = document.createElement('span');
  aqiSpan.textContent = `US AQI ${formatInteger(current.usAqi)}`;
  aqiSpan.style.fontFamily = 'IBM Plex Mono, monospace';
  aqiSpan.style.fontSize = '13px';
  aqiSpan.style.fontWeight = '600';
  aqiSpan.style.color = cat.color;

  header.appendChild(title);
  header.appendChild(aqiSpan);
  container.appendChild(header);

  const statusLine = document.createElement('div');
  statusLine.textContent = `${cat.label} (${cat.range})`;
  statusLine.style.fontSize = '12px';
  statusLine.style.color = '#CBD5E1';
  statusLine.style.marginBottom = '8px';
  container.appendChild(statusLine);

  const metrics = [
    ['PM2.5', current.pm25 !== null ? `${formatMetric(current.pm25)} µg/m³` : 'N/A'],
    ['PM10', current.pm10 !== null ? `${formatMetric(current.pm10)} µg/m³` : 'N/A'],
    ['NO₂', current.no2 !== null ? `${formatMetric(current.no2)} µg/m³` : 'N/A'],
    ['Temp', current.temperature !== null ? `${formatMetric(current.temperature)} °C` : 'N/A'],
    ['Wind', current.windSpeed !== null ? `${formatMetric(current.windSpeed)} km/h` : 'N/A'],
  ];

  const grid = document.createElement('div');
  grid.style.borderTop = '1px solid #1E3250';
  grid.style.paddingTop = '8px';
  grid.style.display = 'grid';
  grid.style.gap = '4px';

  for (const [label, value] of metrics) {
    const row = document.createElement('div');
    row.style.display = 'flex';
    row.style.justifyContent = 'space-between';
    row.style.fontSize = '12px';

    const k = document.createElement('span');
    k.textContent = label;
    k.style.color = '#94A3B8';

    const v = document.createElement('span');
    v.textContent = value;
    v.style.fontFamily = 'IBM Plex Mono, monospace';
    v.style.color = '#F1F5F9';

    row.appendChild(k);
    row.appendChild(v);
    grid.appendChild(row);
  }
  container.appendChild(grid);

  const footer = document.createElement('div');
  footer.textContent = 'Source: Open-Meteo CAMS Gridded Model';
  footer.style.marginTop = '8px';
  footer.style.paddingTop = '6px';
  footer.style.borderTop = '1px solid #1E3250';
  footer.style.fontSize = '10px';
  footer.style.color = '#94A3B8';
  container.appendChild(footer);

  return container;
}

export function PollutionMapView({
  bundle,
  selectedCityId,
  onSelectCity,
  onOpenCityMonitoring,
}: PollutionMapViewProps) {
  const [basemap, setBasemap] = useState<BasemapMode>('dark');
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);

  const selectedDataset =
    bundle.cities.find((c) => c.city.id === selectedCityId) ?? bundle.cities[0];
  const selectedCat = getUsAqiCategory(selectedDataset.current.usAqi);

  // Initialize Leaflet map once
  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: [31.72, 73.85],
      zoom: 8,
      zoomControl: true,
      scrollWheelZoom: true,
    });

    mapInstanceRef.current = map;
    markersLayerRef.current = L.layerGroup().addTo(map);

    return () => {
      map.remove();
      mapInstanceRef.current = null;
      tileLayerRef.current = null;
      markersLayerRef.current = null;
    };
  }, []);

  // Switch basemap layer cleanly
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    if (tileLayerRef.current) {
      map.removeLayer(tileLayerRef.current);
    }

    const url =
      basemap === 'dark'
        ? 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png'
        : 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';

    const attribution =
      basemap === 'dark'
        ? '&copy; OpenStreetMap contributors &copy; CARTO'
        : '&copy; OpenStreetMap contributors';

    tileLayerRef.current = L.tileLayer(url, {
      attribution,
      maxZoom: 18,
    }).addTo(map);
  }, [basemap]);

  // Render verified city markers
  useEffect(() => {
    const layer = markersLayerRef.current;
    if (!layer) return;

    layer.clearLayers();

    for (const dataset of bundle.cities) {
      const { city, current } = dataset;
      const cat = getUsAqiCategory(current.usAqi);
      const isSelected = city.id === selectedCityId;

      const marker = L.circleMarker([city.latitude, city.longitude], {
        radius: isSelected ? 17 : 13,
        fillColor: cat.color,
        color: isSelected ? '#F8FAFC' : '#07101D',
        weight: isSelected ? 3 : 2,
        opacity: 1,
        fillOpacity: 0.85,
      });

      marker.bindTooltip(
        `${city.name} · AQI ${formatInteger(current.usAqi)}`,
        {
          permanent: true,
          direction: 'top',
          offset: [0, -14],
        },
      );

      marker.bindPopup(createSafePopupElement(dataset));
      marker.on('click', () => {
        onSelectCity(city.id);
      });

      marker.addTo(layer);
    }
  }, [bundle.cities, selectedCityId, onSelectCity]);

  const handleFocusCity = (dataset: CityDataset) => {
    onSelectCity(dataset.city.id);
    mapInstanceRef.current?.flyTo([dataset.city.latitude, dataset.city.longitude], 10, {
      duration: 0.7,
    });
  };

  const handleResetView = () => {
    mapInstanceRef.current?.flyTo([31.72, 73.85], 8, { duration: 0.6 });
  };

  return (
    <div className="space-y-8">
      {/* Header & Map Controls */}
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-semibold text-slate-50 tracking-tight">
            Punjab Spatial Air Quality Map
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            Interactive geographic view of Lahore, Gujranwala, and Faisalabad with US EPA AQI color indicators.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#0C182B] border border-slate-800/80">
            <button
              type="button"
              onClick={() => setBasemap('dark')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                basemap === 'dark' ? 'bg-teal-600 text-white' : 'text-slate-400 hover:text-slate-100'
              }`}
            >
              <Layers className="w-3.5 h-3.5" aria-hidden="true" />
              Dark Map
            </button>
            <button
              type="button"
              onClick={() => setBasemap('osm')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                basemap === 'osm' ? 'bg-teal-600 text-white' : 'text-slate-400 hover:text-slate-100'
              }`}
            >
              Street Map
            </button>
          </div>

          <button
            type="button"
            onClick={handleResetView}
            className="px-3 py-2 text-xs font-medium rounded-lg bg-[#0C182B] border border-slate-800/80 text-slate-300 hover:text-white hover:border-slate-700 transition-colors cursor-pointer whitespace-nowrap"
          >
            Reset Punjab View
          </button>
        </div>
      </section>

      {/* Map + Side Inspector */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-8 rounded-xl bg-[#0C182B] border border-slate-800/80 overflow-hidden flex flex-col">
          <div
            ref={mapContainerRef}
            className="w-full h-[460px] lg:h-[540px] z-0"
            aria-label="Interactive Punjab air quality map"
          />
          {/* Map Legend Footer */}
          <div className="p-4 border-t border-slate-800/80 bg-[#0A1424]">
            <div className="text-xs font-medium text-slate-300 mb-2.5">
              US EPA AQI Color Legend (0–500 Scale)
            </div>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-300">
              {US_AQI_LEGEND.map((item) => (
                <div key={item.label} className="flex items-center gap-2">
                  <span
                    className="w-3 h-3 rounded-sm shrink-0"
                    style={{ backgroundColor: item.color }}
                    aria-hidden="true"
                  />
                  <span>{item.label}</span>
                  <span className="font-mono tabular-nums text-slate-500">{item.range}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Side City Inspector */}
        <aside className="lg:col-span-4 rounded-xl bg-[#0C182B] border border-slate-800/80 p-6 flex flex-col justify-between gap-6">
          <div className="space-y-5">
            <div>
              <div className="text-xs text-slate-400 mb-2">Study Cities (Click to Focus)</div>
              <div className="grid grid-cols-3 gap-1.5">
                {bundle.cities.map((c) => (
                  <button
                    key={c.city.id}
                    type="button"
                    onClick={() => handleFocusCity(c)}
                    className={`px-2.5 py-2 text-xs font-medium rounded-lg border transition-colors cursor-pointer text-center truncate ${
                      c.city.id === selectedDataset.city.id
                        ? 'bg-teal-600/20 border-teal-500/60 text-teal-200'
                        : 'bg-[#07101D] border-slate-800 text-slate-400 hover:text-slate-100'
                    }`}
                  >
                    {c.city.name}
                  </button>
                ))}
              </div>
            </div>

            <div className="pt-4 border-t border-slate-800/70 space-y-2">
              <div className="flex items-baseline justify-between gap-2">
                <h3 className="text-xl font-semibold text-slate-50">{selectedDataset.city.name}</h3>
                <span className={`text-xs font-semibold ${selectedCat.textClass}`}>
                  {selectedCat.label}
                </span>
              </div>
              <div className="text-xs font-mono tabular-nums text-slate-400">
                {selectedDataset.city.latitude.toFixed(4)}°N, {selectedDataset.city.longitude.toFixed(4)}°E · Elev. {selectedDataset.city.elevationM} m
              </div>
              <div className="pt-2 flex items-baseline gap-2.5">
                <span
                  className="text-4xl font-bold font-mono tabular-nums"
                  style={{ color: selectedCat.color }}
                >
                  {formatInteger(selectedDataset.current.usAqi)}
                </span>
                <span className="text-xs font-mono text-slate-400">US AQI</span>
              </div>
            </div>

            <dl className="pt-4 border-t border-slate-800/70 space-y-2.5 text-sm">
              <div className="flex justify-between gap-3">
                <dt className="text-slate-400">PM2.5</dt>
                <dd className="font-mono tabular-nums text-slate-100">
                  {selectedDataset.current.pm25 !== null ? `${formatMetric(selectedDataset.current.pm25)} µg/m³` : 'N/A'}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-slate-400">PM10</dt>
                <dd className="font-mono tabular-nums text-slate-100">
                  {selectedDataset.current.pm10 !== null ? `${formatMetric(selectedDataset.current.pm10)} µg/m³` : 'N/A'}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-slate-400">Nitrogen Dioxide (NO₂)</dt>
                <dd className="font-mono tabular-nums text-slate-100">
                  {selectedDataset.current.no2 !== null ? `${formatMetric(selectedDataset.current.no2)} µg/m³` : 'N/A'}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-slate-400">Temperature</dt>
                <dd className="font-mono tabular-nums text-slate-100">
                  {selectedDataset.current.temperature !== null ? `${formatMetric(selectedDataset.current.temperature)} °C` : 'N/A'}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-slate-400">Humidity</dt>
                <dd className="font-mono tabular-nums text-slate-100">
                  {selectedDataset.current.humidity !== null ? `${formatInteger(selectedDataset.current.humidity)} %` : 'N/A'}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-slate-400">Wind</dt>
                <dd className="font-mono tabular-nums text-slate-100">
                  {selectedDataset.current.windSpeed !== null
                    ? `${formatMetric(selectedDataset.current.windSpeed)} km/h · ${formatCompassDirection(selectedDataset.current.windDirection)}`
                    : 'N/A'}
                </dd>
              </div>
            </dl>
          </div>

          <div className="space-y-4">
            <button
              type="button"
              onClick={() => onOpenCityMonitoring(selectedDataset.city.id)}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-teal-600 hover:bg-teal-500 text-white text-sm font-medium transition-colors cursor-pointer"
            >
              <span>Open {selectedDataset.city.name} Monitoring</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>

            <div className="pt-4 border-t border-slate-800/70 flex items-start gap-2.5 text-xs text-slate-400 leading-relaxed">
              <Info className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" aria-hidden="true" />
              <p>
                <span className="text-slate-200 font-medium">Ground Station Coverage Notice:</span>{' '}
                Markers represent verified urban-center coordinates queried from Open-Meteo CAMS (~40 km atmospheric grid). No ground monitoring stations are fabricated in this MVP.
              </p>
            </div>
          </div>
        </aside>
      </section>

      <DataAttributionBar
        bundle={bundle}
        dataTypeLabel="Spatial Atmospheric Grid Points — Open-Meteo CAMS (Not Direct Ground Monitors)"
      />
    </div>
  );
}
