import { useState, useEffect, useCallback } from 'react';
import { fetchApi } from '@/lib/api';

function toError(err: unknown): Error {
  return err instanceof Error ? err : new Error(String(err));
}

export interface MarketPriceRecord {
  id: string;
  state: string;
  district: string;
  mandi: string;
  crop: string;
  variety: string;
  price: number;
  prevPrice?: number | null;
  minPrice?: number | null;
  maxPrice?: number | null;
  unit?: string;
  source?: string;
  dataStatus?: string;
  change: number;
  reportedDate?: string;
  date: string;
}

export interface WeatherCurrent {
  temperature: number | null;
  feelsLike?: number | null;
  humidity: number | null;
  windSpeed: number | null;
  precipitation: number | null;
  condition: string;
  icon: string;
  placeName?: string | null;
  location: { lat: number; lon: number };
}

export interface WeatherForecastDay {
  date: string;
  tempMax: number;
  tempMin: number;
  precipitation: number;
  precipProbability: number;
  windSpeed: number;
  desc: string;
  icon: string;
}

export interface WeatherBundle {
  source: string;
  provider: string;
  lastUpdated: string | null;
  current: WeatherCurrent;
  forecast: WeatherForecastDay[];
  spray: {
    safe: boolean | null;
    status: string;
    conditions: {
      wind: { value: string; unit: string; safe: boolean; limit: number };
      humidity: { value: number; unit: string; safe: boolean; limit: number };
      rain: { expected: boolean; safe: boolean };
    } | null;
    reasons: string[];
    recommendation: string;
  };
  alerts: Array<{ type: string; severity: string; source: string; title: string; description: string }>;
  insights: Array<{ category: string; level: string; message: string }>;
}

export interface FarmRecord {
  id: string;
  name?: string;
  cropType?: string | null;
  variety?: string | null;
  season?: string | null;
  sowingDate?: string | null;
  growthStage?: string | null;
  soilType?: string | null;
  irrigationType?: string | null;
  area?: number | null;
  areaUnit?: string;
  locationLabel?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  status?: string;
  polygon?: { type: 'Polygon'; coordinates: number[][][] } | null;
  assessment?: {
    areaAcres?: number;
    areaHectares?: number;
    perimeterMeters?: number;
    estimatedIrrigationZoneCount?: number;
    plotShape?: string;
  } | null;
  _count?: {
    scans: number;
    calendarEvents: number;
    yieldEstimates: number;
    pestObservations: number;
  };
  createdAt?: string;
}

export interface YieldEstimateData {
  estimatedYield?: string;
  grossIncome?: string;
  netProfit?: string;
  roi?: string;
  riskFactors?: string[];
  tipsToImprove?: string[];
  assumptions?: string[];
  limitations?: string;
  inputSummary?: Record<string, unknown>;
  mlAnalysis?: {
    modelVersion?: string;
    yieldRangeQuintals?: { low: number; expected: number; high: number };
    grossIncomeInr?: number;
    investmentCostInr?: number;
    netProfitInr?: number;
    roiPercent?: number;
    breakEvenPricePerQuintal?: number;
  };
  _provider?: string;
}

export interface FertilizerRecData {
  fertilizer?: string;
  quantity?: string;
  cost?: string;
  applicationMethod?: string;
  timing?: string;
  warnings?: string | string[];
  alternatives?: Array<string | { name?: string; quantity?: string; cost?: string }>;
  assumptions?: string[];
  mlAnalysis?: {
    modelVersion?: string;
    deficiencyScore?: number;
    deficitsKgHa?: { nitrogen: number; phosphorus: number; potassium: number };
    dosagePerAcreKg?: { urea: number; dap: number; mop: number };
    phAnalysis?: { status: string; idealRange: string; advice: string };
  };
  _provider?: string;
}

export interface PestPredictionData {
  pestName?: string;
  riskLevel?: string;
  timeframe?: string;
  reasoning?: string;
  preventiveMeasures?: string[];
  treatmentProducts?: string[];
  disclaimer?: string;
  mlAnalysis?: {
    modelVersion?: string;
    riskScore?: number;
    componentScores?: { fungal: number; suckingPests: number; borers: number };
  };
  _provider?: string;
}

export interface CropCalendarData {
  cropName?: string;
  estimatedDuration?: string;
  harvestDateWindow?: string;
  isSuggestion?: boolean;
  disclaimer?: string;
  phases?: Array<{
    phaseName?: string;
    timeframe?: string;
    description?: string;
    keyTasks?: string[];
  }>;
  _provider?: string;
}

export interface SchemeItem {
  id?: string;
  name?: string;
  eligibility?: string;
  benefits?: string | string[];
  applicationProcess?: string;
  needsOfficialVerification?: boolean;
}

export function useWeatherBundle(lat?: number | null, lon?: number | null) {
  const [data, setData] = useState<WeatherBundle | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const reload = useCallback(async () => {
    try {
      setLoading(true);
      const q = lat != null && lon != null ? `?lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lon)}` : '';
      const result = await fetchApi<WeatherBundle>(`/weather/bundle${q}`);
      setData(result);
      setError(null);
    } catch (err) {
      setError(toError(err));
    } finally {
      setLoading(false);
    }
  }, [lat, lon]);

  useEffect(() => {
    reload();
  }, [reload]);

  return { data, loading, error, reload };
}

export function useFarms() {
  const [data, setData] = useState<FarmRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const reload = useCallback(async () => {
    try {
      setLoading(true);
      const result = await fetchApi<FarmRecord[]>('/farms');
      setData(Array.isArray(result) ? result : []);
      setError(null);
    } catch (err) {
      setError(toError(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    reload();
  }, [reload]);

  return { data, loading, error, reload, setData };
}

export function useYieldAI() {
  const [data, setData] = useState<YieldEstimateData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const calculateYield = async (payload: Record<string, unknown>) => {
    try {
      setLoading(true);
      setError(null);
      const result = await fetchApi<{ estimate: YieldEstimateData; saved?: unknown }>('/yield/estimate', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      setData(result.estimate);
      return result;
    } catch (err) {
      setError(toError(err));
      throw err;
    } finally {
      setLoading(false);
    }
  };

  return { data, loading, error, calculateYield };
}

export function useFertilizerAI() {
  const [data, setData] = useState<FertilizerRecData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const getRecommendation = async (payload: Record<string, unknown>) => {
    try {
      setLoading(true);
      setError(null);
      const result = await fetchApi<{ recommendation: FertilizerRecData; saved?: unknown }>('/fertilizer/recommend', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      setData(result.recommendation);
      return result;
    } catch (err) {
      setError(toError(err));
      throw err;
    } finally {
      setLoading(false);
    }
  };

  return { data, loading, error, getRecommendation };
}

export function useSchemeAI() {
  const [data, setData] = useState<SchemeItem[] | null>(null);
  const [disclaimer, setDisclaimer] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const findSchemes = async (payload: Record<string, unknown>) => {
    try {
      setLoading(true);
      setError(null);
      const result = await fetchApi<{ schemes: SchemeItem[]; disclaimer?: string }>('/scheme/find', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      setData(result.schemes || []);
      setDisclaimer(result.disclaimer || null);
    } catch (err) {
      setError(toError(err));
    } finally {
      setLoading(false);
    }
  };

  return { data, disclaimer, loading, error, findSchemes };
}

export function useCalendarAI() {
  const [data, setData] = useState<CropCalendarData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const generateCalendar = async (payload: Record<string, unknown>) => {
    try {
      setLoading(true);
      setError(null);
      const result = await fetchApi<{ calendar: CropCalendarData }>('/calendar/generate', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      setData(result.calendar);
      return result.calendar;
    } catch (err) {
      setError(toError(err));
      throw err;
    } finally {
      setLoading(false);
    }
  };

  return { data, loading, error, generateCalendar, setData };
}

export function usePestAI() {
  const [data, setData] = useState<PestPredictionData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const predictPest = async (payload: Record<string, unknown>) => {
    try {
      setLoading(true);
      setError(null);
      const result = await fetchApi<{ prediction: PestPredictionData }>('/pest/predict', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      setData(result.prediction);
      return result.prediction;
    } catch (err) {
      setError(toError(err));
      throw err;
    } finally {
      setLoading(false);
    }
  };

  return { data, loading, error, predictPest };
}
