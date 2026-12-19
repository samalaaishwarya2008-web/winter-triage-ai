import { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, HeartHandshake } from 'lucide-react';
import WinterBackdrop from './components/WinterBackdrop';
import Header from './components/Header';
import EnvironmentBanner from './components/EnvironmentBanner';
import SymptomForm from './components/SymptomForm';
import TriageResult from './components/TriageResult';
import CareGuidance from './components/CareGuidance';
import RecoveryPlan from './components/RecoveryPlan';
import HistoryPanel from './components/HistoryPanel';
import { API_BASE_URL, MEDICAL_DISCLAIMER } from './lib/config';

export default function App() {
  const [theme, setTheme] = useState(() => {
    try {
      const saved = window.localStorage.getItem('wintertriage_theme');
      return saved === 'day' ? 'day' : 'night';
    } catch {
      return 'night';
    }
  });

  const [snowEnabled, setSnowEnabled] = useState(() => {
    try {
      const saved = window.localStorage.getItem('wintertriage_cozy_snow');
      return saved === null ? true : saved === 'true';
    } catch {
      return true;
    }
  });

  const [backendStatus, setBackendStatus] = useState('checking');
  const [envData, setEnvData] = useState(null);

  const [selectedSymptoms, setSelectedSymptoms] = useState([]);
  const [freeText, setFreeText] = useState('');
  const [durationDays, setDurationDays] = useState(2);
  const [existingConditions, setExistingConditions] = useState(['none']);

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [result, setResult] = useState(null);

  const [history, setHistory] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState('');
  const [deletingId, setDeletingId] = useState(null);

  // Sync Tailwind .dark class on <html> (on for Cozy Night, off for Snowy Day)
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'night') {
      root.classList.add('dark');
      root.setAttribute('data-theme', 'night');
    } else {
      root.classList.remove('dark');
      root.setAttribute('data-theme', 'day');
    }
    try {
      window.localStorage.setItem('wintertriage_theme', theme);
    } catch {
      // Ignore storage errors
    }
  }, [theme]);

  const handleToggleTheme = () => {
    setTheme((prev) => (prev === 'night' ? 'day' : 'night'));
  };

  const handleToggleSnow = () => {
    setSnowEnabled((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem('wintertriage_cozy_snow', String(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  };

  const loadHistory = useCallback(async () => {
    setHistoryLoading(true);
    setHistoryError('');
    try {
      const res = await fetch(`${API_BASE_URL}/history`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      setHistory(Array.isArray(data.items) ? data.items : []);
      setBackendStatus('online');
    } catch (err) {
      setBackendStatus('offline');
      setHistoryError(
        err.message === 'Failed to fetch'
          ? `FastAPI backend is not reachable at ${API_BASE_URL}. Start it with: uvicorn main:app --reload --port 8000`
          : `Could not load SQLite history (${err.message}).`
      );
    } finally {
      setHistoryLoading(false);
    }
  }, []);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  const handleToggleSymptom = (id) => {
    setSelectedSymptoms((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleToggleCondition = (id) => {
    setExistingConditions((prev) => {
      if (id === 'none') return ['none'];
      const withoutNone = prev.filter((item) => item !== 'none');
      const next = withoutNone.includes(id)
        ? withoutNone.filter((item) => item !== id)
        : [...withoutNone, id];
      return next.length === 0 ? ['none'] : next;
    });
  };

  const handleAnalyze = async () => {
    setSubmitting(true);
    setSubmitError('');

    try {
      const res = await fetch(`${API_BASE_URL}/predict`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          selected_symptoms: selectedSymptoms,
          free_text: freeText,
          duration_days: durationDays,
          existing_conditions: existingConditions,
          low_humidity_trigger: Boolean(envData?.low_humidity_trigger),
          high_aqi_trigger: Boolean(envData?.high_aqi_trigger),
          location_name: envData?.location_name || null,
        }),
      });

      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.detail || `Backend returned HTTP ${res.status}`);
      }

      const data = await res.json();
      setResult(data);
      setBackendStatus('online');
      await loadHistory();
    } catch (err) {
      setResult(null);
      setBackendStatus('offline');
      setSubmitError(
        err.message === 'Failed to fetch'
          ? `Unable to reach FastAPI server at ${API_BASE_URL}. Please start the backend (uvicorn main:app --reload --port 8000) — no mock fallback is used.`
          : err.message
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteHistory = async (id) => {
    setDeletingId(id);
    setHistoryError('');
    try {
      const res = await fetch(`${API_BASE_URL}/history/${id}`, { method: 'DELETE' });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.detail || `Delete failed (HTTP ${res.status})`);
      }
      setHistory((prev) => prev.filter((item) => item.id !== id));
    } catch (err) {
      setHistoryError(err.message || 'Could not delete check-in record.');
    } finally {
      setDeletingId(null);
    }
  };

  const handleReset = () => {
    setSelectedSymptoms([]);
    setFreeText('');
    setDurationDays(2);
    setExistingConditions(['none']);
    setSubmitError('');
  };

  return (
    <div className="relative flex min-h-screen flex-col text-slate-900 transition-colors duration-300 dark:text-slate-100">
      {/* Pinned Cozy Pixel-Art Winter Background (pointer-events: none; z-index: 0) */}
      <WinterBackdrop snowEnabled={snowEnabled} theme={theme} />

      {/* Crisp Foreground App Layer */}
      <div className="relative z-10 flex min-h-screen flex-col">
        <Header
          backendStatus={backendStatus}
          activeTier={result?.triage?.tier || null}
          snowEnabled={snowEnabled}
          onToggleSnow={handleToggleSnow}
          theme={theme}
          onToggleTheme={handleToggleTheme}
        />

        <main className="mx-auto w-full max-w-6xl flex-1 space-y-6 px-4 py-6 pb-48 sm:px-6 sm:py-8 sm:pb-56">
          {/* Live Open-Meteo Weather & US AQI Banner */}
          <EnvironmentBanner envData={envData} onEnvLoaded={setEnvData} />

          {/* Backend Offline / Error Banner */}
          {submitError && (
            <div
              role="alert"
              className="pixel-card flex items-start gap-3 border-rose-300 bg-rose-50/95 px-4 py-3.5 text-sm text-rose-950 backdrop-blur-md dark:border-rose-400/60 dark:bg-rose-950/85 dark:text-rose-100"
            >
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600 dark:text-rose-300" aria-hidden="true" />
              <div>
                <p className="font-pixel text-xs font-bold text-rose-800 dark:text-rose-200">
                  Backend Connection Error
                </p>
                <p className="mt-1 text-xs leading-relaxed text-rose-900 dark:text-rose-100">
                  {submitError}
                </p>
              </div>
            </div>
          )}

          {/* Primary workspace */}
          <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
            <div className="lg:col-span-5">
              <SymptomForm
                selectedSymptoms={selectedSymptoms}
                onToggleSymptom={handleToggleSymptom}
                freeText={freeText}
                onFreeTextChange={setFreeText}
                durationDays={durationDays}
                onDurationChange={setDurationDays}
                existingConditions={existingConditions}
                onToggleCondition={handleToggleCondition}
                envData={envData}
                submitting={submitting}
                onAnalyze={handleAnalyze}
                onReset={handleReset}
              />
            </div>

            <div className="lg:col-span-7">
              <TriageResult result={result} />
            </div>
          </div>

          {/* YELLOW / RED only: Visit Guidance + Sharp Leaflet Hospital Map */}
          {result?.visit_guidance && <CareGuidance result={result} envData={envData} />}

          {/* Real Precautions, Rest Plan, Diet & Recovery Timeline from Backend */}
          <RecoveryPlan result={result} />

          {/* Real SQLite History Panel */}
          <HistoryPanel
            items={history}
            loading={historyLoading}
            error={historyError}
            deletingId={deletingId}
            onRefresh={loadHistory}
            onDelete={handleDeleteHistory}
          />
        </main>

        <footer className="theme-surface border-t border-sky-200/80 bg-white/85 backdrop-blur-md dark:border-slate-700/60 dark:bg-slate-950/75">
          <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-5 text-xs text-slate-600 dark:text-slate-300 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <div className="font-pixel flex items-center gap-2 text-[10px] text-slate-900 dark:text-amber-200">
              <HeartHandshake className="h-4 w-4 text-amber-500 dark:text-amber-300" aria-hidden="true" />
              WinterTriage AI · {theme === 'night' ? 'Cozy Night' : 'Snowy Day'}
            </div>
            <p className="max-w-xl leading-relaxed text-slate-500 dark:text-slate-400 sm:text-right">
              {MEDICAL_DISCLAIMER}
            </p>
          </div>
        </footer>
      </div>
    </div>
  );
}
