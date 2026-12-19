import {
  CalendarDays,
  HeartPulse,
  Loader2,
  Minus,
  Plus,
  RotateCcw,
  Sparkles,
  Stethoscope,
} from 'lucide-react';
import { EXISTING_CONDITIONS, SYMPTOM_CHIPS } from '../lib/config';

export default function SymptomForm({
  selectedSymptoms,
  onToggleSymptom,
  freeText,
  onFreeTextChange,
  durationDays,
  onDurationChange,
  existingConditions,
  onToggleCondition,
  envData,
  submitting,
  onAnalyze,
  onReset,
}) {
  const canSubmit = selectedSymptoms.length > 0 || freeText.trim().length > 0;

  return (
    <section
      aria-labelledby="symptom-input-heading"
      className="pixel-card pixel-card-amber bg-white/90 p-5 backdrop-blur-md dark:bg-slate-900/80 sm:p-6"
    >
      <div className="mb-4 flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-amber-400/50 bg-amber-100 text-amber-800 dark:border-amber-300/40 dark:bg-amber-500/20 dark:text-amber-200">
            <Stethoscope className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2
              id="symptom-input-heading"
              className="font-pixel text-xs font-bold text-slate-900 dark:text-amber-200 sm:text-[13px]"
            >
              Symptom Check-In
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Sent directly to{' '}
              <code className="rounded bg-sky-50 px-1 text-sky-700 dark:bg-slate-800 dark:text-sky-300">
                POST /predict
              </code>
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onReset}
          className="font-pixel inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-slate-100 px-2.5 py-1.5 text-[10px] text-slate-700 transition hover:border-amber-400 hover:bg-amber-50 dark:border-slate-600/80 dark:bg-slate-800/80 dark:text-slate-300 dark:hover:border-amber-300/50 dark:hover:text-amber-100"
        >
          <RotateCcw className="h-3 w-3" aria-hidden="true" />
          Clear
        </button>
      </div>

      {/* Free-text description */}
      <div className="mb-5">
        <label
          htmlFor="symptom-notes"
          className="mb-1.5 block text-sm font-semibold text-slate-900 dark:text-slate-100"
        >
          Describe symptoms in your own words
        </label>
        <textarea
          id="symptom-notes"
          rows={3}
          value={freeText}
          onChange={(e) => onFreeTextChange(e.target.value)}
          placeholder='e.g. "productive wet cough with phlegm for 6 days", "facial sinus pressure and headache", or "confusion / chest pain"'
          className="w-full resize-none rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition focus:border-sky-500 focus:ring-2 focus:ring-sky-400/25 focus:outline-none dark:border-slate-600/80 dark:bg-slate-950/75 dark:text-slate-100 dark:focus:border-amber-400 dark:focus:ring-amber-400/25"
        />
      </div>

      {/* 12 ML feature symptom chips */}
      <div className="mb-5">
        <div className="mb-2 flex items-center justify-between">
          <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Symptom chips (ML features)
          </span>
          <span className="font-pixel rounded bg-sky-100 px-2 py-0.5 text-[10px] text-sky-800 dark:bg-slate-800 dark:text-sky-300">
            {selectedSymptoms.length} ON
          </span>
        </div>
        <div className="flex flex-wrap gap-2">
          {SYMPTOM_CHIPS.map((chip) => {
            const active = selectedSymptoms.includes(chip.id);
            let cls =
              'border-slate-300 bg-white text-slate-800 hover:border-sky-400 hover:bg-sky-50 dark:border-slate-600/80 dark:bg-slate-950/65 dark:text-slate-200 dark:hover:border-sky-400/60 dark:hover:bg-slate-800/90';
            if (active && chip.redFlag) {
              cls =
                'border-rose-600 bg-rose-600 text-white shadow-sm dark:border-rose-300 dark:shadow-[0_0_12px_rgba(244,63,94,0.4)]';
            } else if (active && chip.yellowFlag) {
              cls =
                'border-amber-500 bg-amber-400 text-slate-950 shadow-sm dark:border-amber-200 dark:shadow-[0_0_12px_rgba(251,191,36,0.35)]';
            } else if (active) {
              cls =
                'border-sky-600 bg-sky-500 text-white shadow-sm dark:border-sky-300 dark:text-slate-950 dark:shadow-[0_0_12px_rgba(56,189,248,0.35)]';
            } else if (chip.redFlag) {
              cls =
                'border-rose-300 bg-rose-50 text-rose-800 hover:border-rose-400 dark:border-rose-400/50 dark:bg-rose-950/50 dark:text-rose-200';
            }

            return (
              <button
                key={chip.id}
                type="button"
                aria-pressed={active}
                onClick={() => onToggleSymptom(chip.id)}
                className={`pixel-btn inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-semibold transition ${cls}`}
              >
                {chip.redFlag && (
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${active ? 'bg-white' : 'bg-rose-500 dark:bg-rose-400'}`}
                    aria-hidden="true"
                  />
                )}
                {chip.label}
              </button>
            );
          })}
        </div>
        <p className="mt-2 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
          Emergency overrides also trigger server-side for{' '}
          <span className="font-semibold text-rose-700 dark:text-rose-300">Confusion</span>,{' '}
          <span className="font-semibold text-rose-700 dark:text-rose-300">Chest Pain</span>, or{' '}
          <span className="font-semibold text-rose-700 dark:text-rose-300">Severe Dehydration</span>.
        </p>
      </div>

      {/* Duration slider + stepper */}
      <div className="mb-5 rounded-lg border border-slate-200 bg-slate-50/90 p-4 dark:border-slate-700/80 dark:bg-slate-950/60">
        <div className="mb-2.5 flex items-center justify-between gap-2">
          <label
            htmlFor="duration-slider"
            className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100"
          >
            <CalendarDays className="h-4 w-4 text-amber-600 dark:text-amber-300" aria-hidden="true" />
            Symptom duration
          </label>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              aria-label="Decrease duration"
              onClick={() => onDurationChange(Math.max(1, durationDays - 1))}
              className="flex h-7 w-7 items-center justify-center rounded-md border border-slate-300 bg-white text-slate-700 hover:border-amber-400 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-amber-300/60 dark:hover:text-amber-100"
            >
              <Minus className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <span
              className={`min-w-[70px] rounded-md border px-2 py-1 text-center text-xs font-bold ${
                durationDays > 3
                  ? 'border-amber-400 bg-amber-100 text-amber-900 dark:border-amber-400/50 dark:bg-amber-500/20 dark:text-amber-200'
                  : 'border-emerald-400 bg-emerald-100 text-emerald-900 dark:border-emerald-400/50 dark:bg-emerald-500/20 dark:text-emerald-200'
              }`}
            >
              {durationDays} {durationDays === 1 ? 'day' : 'days'}
            </span>
            <button
              type="button"
              aria-label="Increase duration"
              onClick={() => onDurationChange(Math.min(21, durationDays + 1))}
              className="flex h-7 w-7 items-center justify-center rounded-md border border-slate-300 bg-white text-slate-700 hover:border-amber-400 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-amber-300/60 dark:hover:text-amber-100"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
        <input
          id="duration-slider"
          type="range"
          min={1}
          max={21}
          value={durationDays}
          onChange={(e) => onDurationChange(Number(e.target.value))}
          className="triage-slider w-full"
        />
        <div className="mt-1.5 flex justify-between text-[11px] font-medium text-slate-500 dark:text-slate-400">
          <span>Day 1</span>
          <span className="text-emerald-700 dark:text-emerald-300">≤3d Self-Care</span>
          <span className="text-amber-700 dark:text-amber-300">&gt;3d Visit/Telehealth</span>
          <span>21d</span>
        </div>
      </div>

      {/* Existing conditions */}
      <div className="mb-5">
        <span className="mb-2 flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
          <HeartPulse className="h-4 w-4 text-amber-600 dark:text-amber-300" aria-hidden="true" />
          Existing conditions
        </span>
        <div className="grid grid-cols-3 gap-2">
          {EXISTING_CONDITIONS.map((cond) => {
            const active = existingConditions.includes(cond.id);
            const isRisk = cond.id !== 'none';
            return (
              <button
                key={cond.id}
                type="button"
                aria-pressed={active}
                onClick={() => onToggleCondition(cond.id)}
                className={`pixel-btn rounded-lg border px-3 py-2.5 text-left transition ${
                  active
                    ? isRisk
                      ? 'border-amber-400 bg-amber-100 text-amber-950 dark:border-amber-300 dark:bg-amber-500/20 dark:text-amber-100'
                      : 'border-sky-400 bg-sky-100 text-sky-950 dark:border-sky-300 dark:bg-sky-500/20 dark:text-sky-100'
                    : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-950/60 dark:text-slate-300 dark:hover:border-slate-500 dark:hover:bg-slate-800/80'
                }`}
              >
                <span className="block text-sm font-semibold">{cond.label}</span>
                <span className="mt-0.5 hidden text-[11px] text-slate-500 dark:text-slate-400 sm:block">
                  {cond.hint}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Environmental trigger summary */}
      <div className="mb-4 rounded-lg border border-slate-200 bg-slate-50/90 px-3.5 py-2.5 text-xs text-slate-700 dark:border-slate-700/80 dark:bg-slate-950/60 dark:text-slate-300">
        {envData ? (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span>
              Triggers from{' '}
              <span className="font-semibold text-slate-900 dark:text-amber-200">
                {envData.location_name}
              </span>
              :
            </span>
            <div className="flex gap-1.5 font-semibold">
              <span
                className={`rounded border px-2 py-0.5 text-[11px] ${
                  envData.low_humidity_trigger
                    ? 'border-amber-400 bg-amber-100 text-amber-900 dark:border-amber-400/50 dark:bg-amber-500/20 dark:text-amber-200'
                    : 'border-slate-300 bg-white text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400'
                }`}
              >
                Low Humidity: {envData.low_humidity_trigger ? 'ON' : 'OFF'}
              </span>
              <span
                className={`rounded border px-2 py-0.5 text-[11px] ${
                  envData.high_aqi_trigger
                    ? 'border-rose-400 bg-rose-100 text-rose-900 dark:border-rose-400/50 dark:bg-rose-500/20 dark:text-rose-200'
                    : 'border-slate-300 bg-white text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400'
                }`}
              >
                High AQI: {envData.high_aqi_trigger ? 'ON' : 'OFF'}
              </span>
            </div>
          </div>
        ) : (
          <span className="text-slate-500 dark:text-slate-400">
            Optional: fetch live Open-Meteo Weather &amp; AQI above to include real environmental triggers in the ML model.
          </span>
        )}
      </div>

      {/* Primary Analyze button */}
      <button
        type="button"
        onClick={onAnalyze}
        disabled={submitting || !canSubmit}
        className="font-pixel pixel-btn inline-flex w-full items-center justify-center gap-2 rounded-lg border border-amber-500/70 bg-amber-400 px-5 py-3 text-xs font-bold text-slate-950 shadow-sm hover:bg-amber-300 disabled:cursor-not-allowed disabled:opacity-45 dark:border-amber-200/80 dark:bg-amber-500 dark:shadow-[0_0_20px_rgba(245,158,11,0.3)] dark:hover:bg-amber-400"
      >
        {submitting ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            Analyzing &amp; Saving...
          </>
        ) : (
          <>
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            Analyze Symptoms
          </>
        )}
      </button>
      {!canSubmit && (
        <p className="mt-2 text-center text-[11px] text-slate-500 dark:text-slate-400">
          Pick a symptom chip or type how you feel to run the ML model.
        </p>
      )}
    </section>
  );
}
