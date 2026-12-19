import { useState } from 'react';
import {
  AlertCircle,
  Cloud,
  Crosshair,
  Droplets,
  Loader2,
  MapPin,
  Search,
  Thermometer,
  Wind,
} from 'lucide-react';
import { API_BASE_URL } from '../lib/config';

export default function EnvironmentBanner({ envData, onEnvLoaded }) {
  const [cityInput, setCityInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const fetchEnvironment = async (params) => {
    setLoading(true);
    setError('');
    try {
      const qs = new URLSearchParams(params).toString();
      const res = await fetch(`${API_BASE_URL}/environment?${qs}`);
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.detail || `Server returned HTTP ${res.status}`);
      }
      const data = await res.json();
      onEnvLoaded(data);
    } catch (err) {
      onEnvLoaded(null);
      setError(
        err.message === 'Failed to fetch'
          ? `Cannot reach FastAPI backend at ${API_BASE_URL}. Start uvicorn to load live Open-Meteo weather & AQI.`
          : err.message
      );
    } finally {
      setLoading(false);
    }
  };

  const handleCitySubmit = (e) => {
    e.preventDefault();
    if (!cityInput.trim()) return;
    fetchEnvironment({ city: cityInput.trim() });
  };

  const handleUseGps = () => {
    if (!navigator.geolocation) {
      setError('Geolocation is not supported in your browser. Enter a city name instead.');
      return;
    }
    setLoading(true);
    setError('');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        fetchEnvironment({
          lat: pos.coords.latitude.toFixed(5),
          lon: pos.coords.longitude.toFixed(5),
        });
      },
      (geoErr) => {
        setLoading(false);
        setError(
          geoErr.code === geoErr.PERMISSION_DENIED
            ? 'Location permission denied. Enter a city name to load live Open-Meteo data.'
            : 'Unable to read GPS location. Enter a city name instead.'
        );
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 120000 }
    );
  };

  return (
    <section
      aria-labelledby="env-banner-heading"
      className="pixel-card pixel-card-sky bg-white/90 p-4 backdrop-blur-md dark:bg-slate-900/80 sm:p-5"
    >
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="min-w-0">
          <p className="font-pixel inline-flex items-center gap-1.5 text-[10px] text-sky-700 dark:text-sky-300">
            <Cloud className="h-3.5 w-3.5" aria-hidden="true" />
            Live Weather &amp; AQI (Open-Meteo)
          </p>
          <h2
            id="env-banner-heading"
            className="mt-1 text-sm font-bold text-slate-900 dark:text-slate-100 sm:text-base"
          >
            {envData ? (
              <span className="inline-flex items-center gap-1.5 text-slate-900 dark:text-amber-100">
                <MapPin className="h-4 w-4 text-amber-600 dark:text-amber-300" aria-hidden="true" />
                {envData.location_name}
              </span>
            ) : (
              'Pull live humidity & US AQI into the winter ML model'
            )}
          </h2>
          {envData && (
            <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
              {envData.weather_label} · Real triggers sent with{' '}
              <code className="rounded bg-sky-50 px-1.5 py-0.5 text-[11px] text-sky-800 dark:bg-slate-800 dark:text-amber-200">
                POST /predict
              </code>
            </p>
          )}
        </div>

        <div className="flex flex-col gap-2 sm:flex-row">
          <form onSubmit={handleCitySubmit} className="flex gap-2">
            <input
              type="text"
              value={cityInput}
              onChange={(e) => setCityInput(e.target.value)}
              placeholder="City (e.g. Delhi, London, Boston)"
              aria-label="City for live weather and AQI"
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-sky-500 focus:ring-2 focus:ring-sky-400/25 focus:outline-none dark:border-slate-600/80 dark:bg-slate-950/70 dark:text-slate-100 dark:focus:border-amber-400 dark:focus:ring-amber-400/25 sm:w-52"
            />
            <button
              type="submit"
              disabled={loading || !cityInput.trim()}
              className="font-pixel pixel-btn inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-sky-400/60 bg-sky-100 px-3 py-2 text-[10px] text-sky-900 hover:bg-sky-200 disabled:cursor-not-allowed disabled:opacity-45 dark:border-sky-300/40 dark:bg-sky-500/20 dark:text-sky-100 dark:hover:bg-sky-500/30"
            >
              {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Search className="h-3.5 w-3.5" />}
              Fetch
            </button>
          </form>

          <button
            type="button"
            onClick={handleUseGps}
            disabled={loading}
            className="font-pixel pixel-btn inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg border border-amber-400/70 bg-amber-400 px-3.5 py-2 text-[10px] font-bold text-slate-950 hover:bg-amber-300 disabled:cursor-not-allowed disabled:opacity-55 dark:border-amber-300/60 dark:bg-amber-500 dark:hover:bg-amber-400"
          >
            {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Crosshair className="h-3.5 w-3.5" />}
            Use GPS
          </button>
        </div>
      </div>

      {error && (
        <div className="mt-3 flex items-start gap-2 rounded-lg border border-rose-300 bg-rose-50 px-3 py-2.5 text-xs text-rose-900 dark:border-rose-400/50 dark:bg-rose-950/70 dark:text-rose-100">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-300" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {envData && (
        <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          <div className="rounded-lg border border-slate-200 bg-slate-50/90 p-3 dark:border-slate-700/80 dark:bg-slate-950/60">
            <p className="flex items-center gap-1 text-[11px] font-medium text-sky-700 dark:text-sky-200/80">
              <Thermometer className="h-3.5 w-3.5 text-sky-600 dark:text-sky-300" />
              Temperature
            </p>
            <p className="mt-1 text-lg font-extrabold text-slate-900 dark:text-slate-100">
              {envData.temperature_c != null ? `${envData.temperature_c}°C` : '—'}
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Feels {envData.feels_like_c != null ? `${envData.feels_like_c}°C` : '—'}
            </p>
          </div>

          <div
            className={`rounded-lg border p-3 ${
              envData.low_humidity_trigger
                ? 'border-amber-300 bg-amber-50 dark:border-amber-400/55 dark:bg-amber-950/45'
                : 'border-slate-200 bg-slate-50/90 dark:border-slate-700/80 dark:bg-slate-950/60'
            }`}
          >
            <p className="flex items-center gap-1 text-[11px] font-medium text-sky-700 dark:text-sky-200/80">
              <Droplets className="h-3.5 w-3.5 text-sky-600 dark:text-sky-300" />
              Humidity
            </p>
            <p className="mt-1 text-lg font-extrabold text-slate-900 dark:text-slate-100">
              {envData.humidity_pct != null ? `${envData.humidity_pct}%` : '—'}
            </p>
            <p
              className={`text-[11px] font-semibold ${
                envData.low_humidity_trigger
                  ? 'text-amber-800 dark:text-amber-300'
                  : 'text-emerald-700 dark:text-emerald-300'
              }`}
            >
              {envData.low_humidity_trigger ? 'Dry-air trigger (<35%)' : 'Comfortable level'}
            </p>
          </div>

          <div
            className={`rounded-lg border p-3 ${
              envData.high_aqi_trigger
                ? 'border-rose-300 bg-rose-50 dark:border-rose-400/55 dark:bg-rose-950/45'
                : 'border-slate-200 bg-slate-50/90 dark:border-slate-700/80 dark:bg-slate-950/60'
            }`}
          >
            <p className="flex items-center gap-1 text-[11px] font-medium text-sky-700 dark:text-sky-200/80">
              <Wind className="h-3.5 w-3.5 text-amber-600 dark:text-amber-300" />
              US AQI
            </p>
            <p className="mt-1 text-lg font-extrabold text-slate-900 dark:text-slate-100">
              {envData.us_aqi != null ? Math.round(envData.us_aqi) : '—'}
            </p>
            <p
              className={`text-[11px] font-semibold ${
                envData.high_aqi_trigger
                  ? 'text-rose-700 dark:text-rose-300'
                  : 'text-emerald-700 dark:text-emerald-300'
              }`}
            >
              {envData.aqi_category}
              {envData.high_aqi_trigger ? ' (Trigger)' : ''}
            </p>
          </div>

          <div className="rounded-lg border border-slate-200 bg-slate-50/90 p-3 dark:border-slate-700/80 dark:bg-slate-950/60">
            <p className="text-[11px] font-medium text-sky-700 dark:text-sky-200/80">PM2.5 / PM10</p>
            <p className="mt-1 text-lg font-extrabold text-slate-900 dark:text-slate-100">
              {envData.pm2_5 != null ? envData.pm2_5 : '—'}
              <span className="ml-1 text-xs font-medium text-slate-500 dark:text-slate-400">µg/m³</span>
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              PM10: {envData.pm10 != null ? `${envData.pm10} µg/m³` : '—'}
            </p>
          </div>
        </div>
      )}
    </section>
  );
}
