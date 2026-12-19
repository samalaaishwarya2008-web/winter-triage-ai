import {
  Activity,
  AlertOctagon,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Cpu,
  Database,
  Info,
  ShieldAlert,
  Users,
} from 'lucide-react';
import { MEDICAL_DISCLAIMER, TIER_STYLES } from '../lib/config';

export default function TriageResult({ result }) {
  if (!result) {
    return (
      <section
        id="triage-result"
        className="pixel-card flex min-h-[420px] flex-col items-center justify-center bg-white/90 p-8 text-center backdrop-blur-md dark:bg-slate-900/75"
      >
        <div className="flex h-14 w-14 items-center justify-center rounded-xl border border-amber-400/50 bg-amber-100 text-amber-700 dark:border-amber-300/45 dark:bg-amber-500/15 dark:text-amber-200 dark:shadow-[0_0_20px_rgba(245,158,11,0.18)]">
          <Cpu className="h-7 w-7" aria-hidden="true" />
        </div>
        <h2 className="font-pixel mt-4 text-sm font-bold text-slate-900 dark:text-amber-200">
          Awaiting Check-In
        </h2>
        <p className="mt-2 max-w-md text-sm leading-relaxed text-slate-600 dark:text-slate-300">
          Select your symptoms and click{' '}
          <span className="font-semibold text-amber-700 dark:text-amber-300">Analyze Symptoms</span>.
          WinterTriage AI will call your FastAPI backend, run{' '}
          <code className="rounded bg-sky-50 px-1.5 py-0.5 text-xs text-sky-800 dark:bg-slate-800 dark:text-sky-300">
            model.joblib.predict_proba()
          </code>
          , and save the check-in to SQLite.
        </p>
        <p className="font-pixel mt-4 text-[10px] text-slate-400">
          0 Mock Data · Live Backend Only
        </p>
      </section>
    );
  }

  const { triage, triggered_red_flags, prediction, matched_symptoms, checkin_id, created_at } = result;
  const style = TIER_STYLES[triage.tier] || TIER_STYLES.GREEN;
  const TierIcon =
    triage.tier === 'RED' ? AlertOctagon : triage.tier === 'YELLOW' ? AlertTriangle : CheckCircle2;

  return (
    <div id="triage-result" className="space-y-4 scroll-mt-20">
      {/* 3-Tier Triage Badge Card */}
      <section
        aria-labelledby="triage-tier-heading"
        className={`pixel-card animate-soft-fade border p-5 ring-1 sm:p-6 ${style.accentBg} ${style.accentBorder} ${style.ring}`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span
            className={`font-pixel inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[10px] font-bold shadow-sm ${style.badgeBg} ${style.badgeText}`}
          >
            <TierIcon className="h-3.5 w-3.5" aria-hidden="true" />
            {style.badge}
          </span>
          <span className="font-pixel inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white/85 px-2.5 py-1 text-[10px] text-slate-700 dark:border-slate-600/70 dark:bg-slate-950/70 dark:text-amber-200">
            <Database className="h-3 w-3 text-sky-600 dark:text-sky-300" aria-hidden="true" />
            #{checkin_id} Saved
          </span>
        </div>

        <h2
          id="triage-tier-heading"
          className={`mt-3 text-xl font-extrabold tracking-tight sm:text-2xl ${style.accentText}`}
        >
          {triage.headline}
        </h2>
        <p className="mt-1.5 text-sm leading-relaxed text-slate-700 dark:text-slate-200">
          {triage.summary}
        </p>

        {triggered_red_flags?.length > 0 && (
          <div className="mt-4 rounded-lg border border-rose-300 bg-white/95 p-3.5 dark:border-rose-400/60 dark:bg-slate-950/80">
            <p className="font-pixel flex items-center gap-1.5 text-[10px] text-rose-700 dark:text-rose-300">
              <ShieldAlert className="h-4 w-4" aria-hidden="true" />
              Emergency Override Triggered
            </p>
            <ul className="mt-2 space-y-2">
              {triggered_red_flags.map((flag) => (
                <li key={flag.id} className="text-xs leading-relaxed text-slate-800 dark:text-slate-200">
                  <span className="font-bold text-rose-800 dark:text-rose-300">{flag.label}</span>
                  {flag.matched_text && (
                    <span className="ml-1.5 rounded border border-rose-300 bg-rose-100 px-1.5 py-0.5 text-[11px] font-medium text-rose-800 dark:border-rose-400/40 dark:bg-rose-500/20 dark:text-rose-200">
                      &ldquo;{flag.matched_text}&rdquo;
                    </span>
                  )}
                  <span className="mt-0.5 block text-slate-600 dark:text-slate-300">{flag.reason}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div className="rounded-lg border border-slate-200/80 bg-white/80 p-3 dark:border-slate-700/70 dark:bg-slate-950/60">
            <p className="font-pixel text-[10px] text-slate-500 dark:text-slate-400">
              Why {triage.tier}
            </p>
            <ul className="mt-2 space-y-1.5">
              {triage.reasons.map((r) => (
                <li key={r} className="flex items-start gap-2 text-xs text-slate-700 dark:text-slate-200">
                  <span className={`mt-1.5 h-1.5 w-1.5 shrink-0 ${style.dot}`} />
                  <span>{r}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-lg border border-slate-200/80 bg-white/80 p-3 dark:border-slate-700/70 dark:bg-slate-950/60">
            <p className="font-pixel text-[10px] text-slate-500 dark:text-slate-400">Next Steps</p>
            <ul className="mt-2 space-y-1.5">
              {triage.actions.map((a) => (
                <li key={a} className="flex items-start gap-2 text-xs text-slate-700 dark:text-slate-200">
                  <span className={`mt-1.5 h-1.5 w-1.5 shrink-0 ${style.dot}`} />
                  <span>{a}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Real RandomForest ML Prediction */}
      <section
        aria-labelledby="prediction-heading"
        className="pixel-card bg-white/90 p-5 backdrop-blur-md dark:bg-slate-900/80 sm:p-6"
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="font-pixel flex items-center gap-1.5 text-[10px] text-sky-700 dark:text-sky-300">
              <Activity className="h-3.5 w-3.5" aria-hidden="true" />
              {prediction.model_type}
            </p>
            <h3
              id="prediction-heading"
              className="mt-1.5 text-2xl font-extrabold tracking-tight text-slate-900 dark:text-amber-100"
            >
              {prediction.condition}
            </h3>
            <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
              <span className="rounded border border-sky-300 bg-sky-50 px-2.5 py-0.5 font-medium text-sky-800 dark:border-sky-400/40 dark:bg-sky-500/15 dark:text-sky-200">
                {prediction.short_tag}
              </span>
              <span className="inline-flex items-center gap-1">
                <Clock className="h-3.5 w-3.5 text-amber-600 dark:text-amber-300" />
                {prediction.typical_duration}
              </span>
              <span className="inline-flex items-center gap-1">
                <Users className="h-3.5 w-3.5 text-amber-600 dark:text-amber-300" />
                {prediction.contagious}
              </span>
            </div>
          </div>

          <div className="w-full rounded-lg border border-amber-300/80 bg-amber-50/70 p-3 dark:border-amber-400/35 dark:bg-slate-950/70 sm:w-52">
            <div className="flex items-baseline justify-between">
              <span className="font-pixel text-[10px] text-slate-500 dark:text-slate-400">Prob.</span>
              <span className="text-lg font-extrabold text-amber-700 dark:text-amber-300">
                {prediction.confidence.toFixed(1)}%
              </span>
            </div>
            <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-sm border border-amber-200 bg-white dark:border-slate-700 dark:bg-slate-800">
              <div
                className="h-full bg-gradient-to-r from-amber-500 to-amber-300 transition-all duration-500"
                style={{ width: `${Math.min(100, Math.max(4, prediction.confidence))}%` }}
              />
            </div>
            <p className="mt-1 text-[11px] font-medium text-slate-600 dark:text-slate-300">
              {prediction.confidence_label}
            </p>
          </div>
        </div>

        <p className="mt-3 text-sm leading-relaxed text-slate-700 dark:text-slate-200">
          {prediction.overview}
        </p>

        {/* Matched symptoms */}
        <div className="mt-4">
          <p className="mb-2 text-xs font-semibold text-slate-700 dark:text-slate-300">
            Parsed symptoms ({matched_symptoms.length})
          </p>
          <div className="flex flex-wrap gap-1.5">
            {matched_symptoms.map((s) => (
              <span
                key={s.id}
                className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium ${
                  s.red_flag
                    ? 'border-rose-300 bg-rose-50 text-rose-800 dark:border-rose-400/50 dark:bg-rose-500/20 dark:text-rose-200'
                    : 'border-sky-300 bg-sky-50 text-sky-900 dark:border-sky-400/40 dark:bg-sky-500/15 dark:text-sky-100'
                }`}
              >
                {s.label}
                <span className="text-[10px] opacity-70">
                  {s.source === 'both' ? 'chip + text' : s.source}
                </span>
              </span>
            ))}
          </div>
        </div>

        {/* All 5 real predict_proba() bars */}
        <div className="mt-4 border-t border-slate-200 pt-4 dark:border-slate-700/70">
          <p className="font-pixel mb-2.5 text-[10px] text-slate-500 dark:text-slate-400">
            Class Probabilities (predict_proba)
          </p>
          <div className="space-y-2">
            {prediction.probabilities.map((entry, idx) => (
              <div key={entry.condition} className="grid grid-cols-12 items-center gap-2 text-xs">
                <span
                  className={`col-span-5 truncate sm:col-span-4 ${
                    idx === 0
                      ? 'font-bold text-slate-900 dark:text-amber-200'
                      : 'font-medium text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {entry.condition}
                </span>
                <div className="col-span-5 h-2 overflow-hidden rounded-sm border border-slate-200 bg-slate-100 dark:border-slate-700 dark:bg-slate-800 sm:col-span-6">
                  <div
                    className={`h-full transition-all duration-500 ${
                      idx === 0 ? 'bg-amber-500 dark:bg-amber-400' : 'bg-sky-500/80 dark:bg-sky-400/75'
                    }`}
                    style={{ width: `${Math.max(1, entry.probability)}%` }}
                  />
                </div>
                <span className="col-span-2 text-right font-semibold text-slate-700 dark:text-slate-200">
                  {entry.probability.toFixed(1)}%
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Medical Disclaimer */}
        <div className="mt-4 flex items-start gap-2.5 rounded-lg border border-sky-200 bg-sky-50/90 p-3.5 text-xs leading-relaxed text-sky-950 dark:border-sky-400/35 dark:bg-sky-950/45 dark:text-sky-100">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-sky-600 dark:text-sky-300" aria-hidden="true" />
          <div>
            <p>
              <span className="font-semibold text-sky-900 dark:text-sky-200">Medical Disclaimer: </span>
              {MEDICAL_DISCLAIMER}
            </p>
            <p className="mt-1 text-[11px] text-sky-800/80 dark:text-sky-200/75">
              Evaluated &amp; stored at {new Date(created_at).toLocaleString()}
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
