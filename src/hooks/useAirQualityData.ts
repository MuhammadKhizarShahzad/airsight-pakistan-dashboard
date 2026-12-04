import { useCallback, useEffect, useState } from 'react';
import type { AirQualityBundle } from '../types/airQuality';

export type HistoryWindowDays = 7 | 14 | 30;

interface UseAirQualityState {
  bundle: AirQualityBundle | null;
  loading: boolean;
  refreshing: boolean;
  error: string | null;
  pastDays: HistoryWindowDays;
  setPastDays: (days: HistoryWindowDays) => void;
  refresh: () => Promise<void>;
}

export function useAirQualityData(): UseAirQualityState {
  const [pastDays, setPastDays] = useState<HistoryWindowDays>(14);
  const [bundle, setBundle] = useState<AirQualityBundle | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async (days: HistoryWindowDays) => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(`/api/air-quality/bundle?days=${days}`);
      if (!response.ok) {
        const body = (await response.json().catch(() => null)) as { error?: string; detail?: string } | null;
        throw new Error(body?.detail || body?.error || `Request failed with status ${response.status}`);
      }
      const data = (await response.json()) as AirQualityBundle;
      setBundle(data);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to fetch air quality data.';
      setError(message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData(pastDays);
  }, [loadData, pastDays]);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    setError(null);
    try {
      const response = await fetch('/api/air-quality/refresh', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ days: pastDays }),
      });
      if (!response.ok) {
        const body = (await response.json().catch(() => null)) as { error?: string; detail?: string } | null;
        throw new Error(body?.detail || body?.error || `Refresh failed with status ${response.status}`);
      }
      const data = (await response.json()) as AirQualityBundle;
      setBundle(data);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to refresh air quality data.';
      setError(message);
    } finally {
      setRefreshing(false);
    }
  }, [pastDays]);

  return {
    bundle,
    loading,
    refreshing,
    error,
    pastDays,
    setPastDays,
    refresh,
  };
}
