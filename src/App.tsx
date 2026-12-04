import { useState } from 'react';
import { Layout } from './components/Layout';
import { DashboardSkeleton, DataErrorState } from './components/LoadingSkeleton';
import { OverviewView } from './components/OverviewView';
import { MonitoringView } from './components/MonitoringView';
import { HistoricalView } from './components/HistoricalView';
import { ForecastView } from './components/ForecastView';
import { PollutionMapView } from './components/PollutionMapView';
import { InsightsView } from './components/InsightsView';
import { ResearchView } from './components/ResearchView';
import { useAirQualityData } from './hooks/useAirQualityData';
import type { CityId, NavSection } from './types/airQuality';
import { formatTimestampPKT } from './utils/aqi';

export default function App() {
  const [activeSection, setActiveSection] = useState<NavSection>('overview');
  const [selectedCityId, setSelectedCityId] = useState<CityId>('lahore');

  const {
    bundle,
    loading,
    refreshing,
    error,
    pastDays,
    setPastDays,
    refresh,
  } = useAirQualityData();

  const handleOpenCityMonitoring = (cityId: CityId) => {
    setSelectedCityId(cityId);
    setActiveSection('monitoring');
  };

  const lastUpdatedLabel = bundle?.fetchedAt
    ? `Updated ${formatTimestampPKT(bundle.fetchedAt)}`
    : loading
      ? 'Fetching Open-Meteo data...'
      : 'Data unavailable';

  const renderContent = () => {
    if (activeSection === 'research') {
      return <ResearchView bundle={bundle} />;
    }

    if (loading && !bundle) {
      return <DashboardSkeleton />;
    }

    if (error && !bundle) {
      return <DataErrorState message={error} onRetry={() => void refresh()} />;
    }

    if (!bundle) {
      return (
        <DataErrorState
          message="No air quality dataset was returned by the backend service."
          onRetry={() => void refresh()}
        />
      );
    }

    switch (activeSection) {
      case 'overview':
        return (
          <OverviewView
            bundle={bundle}
            onSelectCityMonitoring={handleOpenCityMonitoring}
          />
        );
      case 'monitoring':
        return (
          <MonitoringView
            bundle={bundle}
            selectedCityId={selectedCityId}
            onSelectCity={setSelectedCityId}
          />
        );
      case 'historical':
        return (
          <HistoricalView
            bundle={bundle}
            selectedCityId={selectedCityId}
            onSelectCity={setSelectedCityId}
            pastDays={pastDays}
            onChangePastDays={setPastDays}
          />
        );
      case 'forecast':
        return (
          <ForecastView
            bundle={bundle}
            selectedCityId={selectedCityId}
            onSelectCity={setSelectedCityId}
          />
        );
      case 'map':
        return (
          <PollutionMapView
            bundle={bundle}
            selectedCityId={selectedCityId}
            onSelectCity={setSelectedCityId}
            onOpenCityMonitoring={handleOpenCityMonitoring}
          />
        );
      case 'insights':
        return (
          <InsightsView
            bundle={bundle}
            selectedCityId={selectedCityId}
            onSelectCity={setSelectedCityId}
            pastDays={pastDays}
            onChangePastDays={setPastDays}
          />
        );
      default:
        return (
          <OverviewView
            bundle={bundle}
            onSelectCityMonitoring={handleOpenCityMonitoring}
          />
        );
    }
  };

  return (
    <Layout
      activeSection={activeSection}
      onSelectSection={setActiveSection}
      onRefresh={() => void refresh()}
      refreshing={refreshing}
      lastUpdatedLabel={lastUpdatedLabel}
    >
      {error && bundle && (
        <div
          role="alert"
          className="mb-6 rounded-lg bg-amber-950/40 border border-amber-800/70 px-4 py-3 text-xs text-amber-200"
        >
          Refresh warning: {error}. Displaying the most recently retrieved valid dataset.
        </div>
      )}
      {renderContent()}
    </Layout>
  );
}
