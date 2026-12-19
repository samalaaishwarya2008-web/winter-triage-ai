import { useState } from 'react';
import {
  Car,
  Check,
  ClipboardCheck,
  Clock,
  Copy,
  MapPinned,
  ShieldAlert,
  Video,
} from 'lucide-react';
import { TIER_STYLES } from '../lib/config';
import LeafletMap from './LeafletMap';

export default function CareGuidance({ result, envData }) {
  const [checkedIds, setCheckedIds] = useState({});
  const [copied, setCopied] = useState(false);

  if (!result?.visit_guidance) return null;

  const tier = result.triage.tier;
  const style = TIER_STYLES[tier] || TIER_STYLES.YELLOW;
  const isRed = tier === 'RED';
  const guidance = result.visit_guidance;
  const checklist = guidance.pre_visit_checklist;
  const completedCount = checklist.filter((item) => checkedIds[item.id]).length;
  const progressPct = Math.round((completedCount / checklist.length) * 100);

  const toggleItem = (id) => {
    setCheckedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleCopySummary = async () => {
    try {
      await navigator.clipboard.writeText(result.symptom_summary_text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = result.symptom_summary_text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    }
  };

  return (
    <section
      id="care-guidance"
      className={`pixel-card animate-soft-fade space-y-5 border p-5 backdrop-blur-md sm:p-6 ${
        isRed
          ? 'border-rose-300 bg-rose-50/92 dark:border-rose-400/65 dark:bg-rose-950/65'
          : 'border-amber-300 bg-amber-50/88 dark:border-amber-400/55 dark:bg-slate-900/82'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div
            className={`flex h-10 w-10 items-center justify-center rounded-lg border ${
              isRed
                ? 'border-rose-400 bg-rose-600 text-white'
                : 'border-amber-400 bg-amber-400 text-slate-950 dark:bg-amber-500'
            }`}
          >
            <ShieldAlert className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2
              className={`font-pixel text-xs font-bold sm:text-sm ${
                isRed ? 'text-rose-900 dark:text-rose-200' : 'text-amber-950 dark:text-amber-200'
              }`}
            >
              {isRed ? 'Emergency Care & Map' : 'Clinic Visit & Safety Plan'}
            </h2>
            <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
              Unlocked exclusively for{' '}
              <span className="font-bold text-slate-900 dark:text-slate-100">{tier}</span> results.
            </p>
          </div>
        </div>
        <span
          className={`font-pixel rounded-lg px-3 py-1 text-[10px] font-bold ${style.badgeBg} ${style.badgeText}`}
        >
          {style.badge}
        </span>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        {/* Best Time to Visit */}
        <div className="rounded-xl border border-slate-200 bg-white/95 p-5 dark:border-slate-700/80 dark:bg-slate-950/65">
          <div className="mb-3 flex items-center gap-2">
            <Clock
              className={`h-4 w-4 ${
                isRed ? 'text-rose-600 dark:text-rose-300' : 'text-amber-600 dark:text-amber-300'
              }`}
            />
            <h3 className="font-pixel text-[11px] text-slate-900 dark:text-slate-100">
              Best Time to Visit
            </h3>
          </div>

          <div
            className={`rounded-lg border p-3.5 ${
              isRed
                ? 'border-rose-300 bg-rose-50 text-rose-950 dark:border-rose-400/50 dark:bg-rose-500/15 dark:text-rose-100'
                : 'border-amber-300 bg-amber-50 text-amber-950 dark:border-amber-400/50 dark:bg-amber-500/15 dark:text-amber-100'
            }`}
          >
            <p className="text-sm font-extrabold">{guidance.best_time_to_visit.window}</p>
            <p className="mt-1 flex items-center gap-1.5 text-xs font-medium opacity-90">
              {!isRed && <Video className="h-3.5 w-3.5 shrink-0" />}
              {guidance.best_time_to_visit.secondary}
            </p>
          </div>

          <p className="mt-3 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
            {guidance.best_time_to_visit.rationale}
          </p>

          <div className="mt-4 border-t border-slate-200 pt-4 dark:border-slate-700/70">
            <h4 className="font-pixel mb-2 flex items-center gap-1.5 text-[10px] text-sky-700 dark:text-sky-300">
              <Car className="h-3.5 w-3.5" />
              {guidance.safest_path.headline}
            </h4>
            <ul className="space-y-1.5">
              {guidance.safest_path.tips.map((tip) => (
                <li key={tip} className="flex items-start gap-2 text-xs leading-relaxed text-slate-700 dark:text-slate-200">
                  <span
                    className={`mt-1.5 h-1.5 w-1.5 shrink-0 ${
                      isRed ? 'bg-rose-500 dark:bg-rose-400' : 'bg-sky-500 dark:bg-sky-400'
                    }`}
                  />
                  <span>{tip}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Pre-Visit Checklist */}
        <div className="rounded-xl border border-slate-200 bg-white/95 p-5 dark:border-slate-700/80 dark:bg-slate-950/65">
          <div className="mb-2 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <ClipboardCheck className="h-4 w-4 text-amber-600 dark:text-amber-300" />
              <h3 className="font-pixel text-[11px] text-slate-900 dark:text-slate-100">
                Pre-Visit Checklist
              </h3>
            </div>
            <span className="font-pixel text-[10px] text-amber-700 dark:text-amber-300">
              {completedCount}/{checklist.length} READY
            </span>
          </div>

          <div className="mb-4 h-2 w-full overflow-hidden rounded-sm border border-slate-200 bg-slate-100 dark:border-slate-700 dark:bg-slate-800">
            <div
              className="h-full bg-amber-500 transition-all duration-300 dark:bg-amber-400"
              style={{ width: `${progressPct}%` }}
            />
          </div>

          <ul className="space-y-2">
            {checklist.map((item) => {
              const checked = Boolean(checkedIds[item.id]);
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    aria-pressed={checked}
                    onClick={() => toggleItem(item.id)}
                    className={`flex w-full items-start gap-2.5 rounded-lg border p-3 text-left transition ${
                      checked
                        ? 'border-emerald-300 bg-emerald-50 dark:border-emerald-400/40 dark:bg-emerald-950/40'
                        : 'border-slate-200 bg-slate-50/70 hover:border-amber-300 dark:border-slate-700/80 dark:bg-slate-900/75 dark:hover:border-amber-300/45'
                    }`}
                  >
                    <span
                      className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-sm border ${
                        checked
                          ? 'border-emerald-500 bg-emerald-500 text-white dark:border-emerald-400 dark:text-slate-950'
                          : 'border-slate-300 bg-white dark:border-slate-500 dark:bg-slate-950'
                      }`}
                    >
                      {checked && <Check className="h-3 w-3" />}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-1.5">
                        <span
                          className={`text-xs font-bold ${
                            checked
                              ? 'text-emerald-800 line-through opacity-80 dark:text-emerald-200'
                              : 'text-slate-900 dark:text-slate-100'
                          }`}
                        >
                          {item.label}
                        </span>
                        <span className="rounded border border-slate-200 bg-white px-1.5 py-0.5 text-[10px] font-semibold text-amber-800 dark:border-slate-600 dark:bg-slate-800 dark:text-amber-200">
                          {item.priority}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[11px] leading-snug text-slate-500 dark:text-slate-400">
                        {item.detail}
                      </p>
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>

          <button
            type="button"
            onClick={handleCopySummary}
            className="font-pixel pixel-btn mt-4 inline-flex w-full items-center justify-center gap-2 rounded-lg border border-sky-400/60 bg-sky-100 px-4 py-2.5 text-[10px] font-bold text-sky-900 hover:bg-sky-200 dark:border-sky-300/50 dark:bg-sky-500/20 dark:text-sky-100 dark:hover:bg-sky-500/30"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-300" />
                Summary Copied!
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                Copy Symptom Summary
              </>
            )}
          </button>
        </div>
      </div>

      {/* Sharp Leaflet map container */}
      <div className="rounded-xl border border-slate-200 bg-white/95 p-5 dark:border-slate-700/80 dark:bg-slate-950/75">
        <div className="mb-3 flex items-center gap-2">
          <MapPinned
            className={`h-5 w-5 ${isRed ? 'text-rose-600 dark:text-rose-400' : 'text-sky-600 dark:text-sky-300'}`}
          />
          <div>
            <h3 className="font-pixel text-[11px] text-slate-900 dark:text-amber-200">
              Safest Path — Live Hospitals (5 km)
            </h3>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              OpenStreetMap Nominatim + Overpass API + OSRM driving route.
            </p>
          </div>
        </div>
        <LeafletMap isRed={isRed} initialEnvLocation={envData} />
      </div>
    </section>
  );
}
