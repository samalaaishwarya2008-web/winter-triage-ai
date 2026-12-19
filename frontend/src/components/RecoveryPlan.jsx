import {
  Apple,
  Ban,
  Check,
  Milestone,
  Moon,
  Shield,
  Sun,
  Sunrise,
  Sunset,
} from 'lucide-react';

const WINDOW_ICONS = {
  Morning: Sunrise,
  Midday: Sun,
  Evening: Sunset,
  Night: Moon,
};

export default function RecoveryPlan({ result }) {
  if (!result) return null;

  const { prediction, precautions, daily_rest_plan, diet, recovery_timeline } = result;

  return (
    <div className="space-y-6">
      {/* Precautions & Daily Rest Plan */}
      <section className="pixel-card bg-white/90 p-5 backdrop-blur-md dark:bg-slate-900/80 sm:p-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-sky-300 bg-sky-100 text-sky-700 dark:border-sky-300/40 dark:bg-sky-500/20 dark:text-sky-200">
              <Shield className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2 className="font-pixel text-xs font-bold text-slate-900 dark:text-amber-200 sm:text-sm">
                Precautions &amp; Rest Plan
              </h2>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                Tailored for{' '}
                <span className="font-semibold text-sky-700 dark:text-sky-200">
                  {prediction.condition}
                </span>
              </p>
            </div>
          </div>
          <span className="font-pixel rounded-lg border border-sky-300 bg-sky-50 px-3 py-1 text-[10px] text-sky-800 dark:border-sky-400/35 dark:bg-sky-500/15 dark:text-sky-200">
            Humidity: 40–50%
          </span>
        </div>

        <div className="mb-5 grid gap-2.5 sm:grid-cols-2">
          {precautions.map((item) => (
            <div
              key={item}
              className="flex items-start gap-2.5 rounded-lg border border-slate-200 bg-slate-50/90 p-3 dark:border-slate-700/80 dark:bg-slate-950/60"
            >
              <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border border-emerald-300 bg-emerald-100 text-emerald-700 dark:border-emerald-400/40 dark:bg-emerald-500/20 dark:text-emerald-300">
                <Check className="h-3 w-3" aria-hidden="true" />
              </span>
              <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-200 sm:text-[13px]">
                {item}
              </p>
            </div>
          ))}
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {daily_rest_plan.map((block) => {
            const Icon = WINDOW_ICONS[block.window] || Sun;
            return (
              <div
                key={block.window}
                className="rounded-lg border border-amber-300/60 bg-amber-50/60 p-4 dark:border-amber-400/25 dark:bg-slate-950/65"
              >
                <div className="font-pixel flex items-center gap-2 text-[10px] text-amber-800 dark:text-amber-300">
                  <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{block.window}</span>
                </div>
                <h3 className="mt-2 text-sm font-bold text-slate-900 dark:text-slate-100">
                  {block.title}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  {block.detail}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Targeted Diet & Nutrients */}
      <section className="pixel-card bg-white/90 p-5 backdrop-blur-md dark:bg-slate-900/80 sm:p-6">
        <div className="mb-5 flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-emerald-300 bg-emerald-100 text-emerald-700 dark:border-emerald-300/40 dark:bg-emerald-500/20 dark:text-emerald-200">
            <Apple className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="font-pixel text-xs font-bold text-slate-900 dark:text-amber-200 sm:text-sm">
              Targeted Diet &amp; Nutrients
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Winter foods to prioritize and limit — with why each helps.
            </p>
          </div>
        </div>

        <div className="grid gap-5 lg:grid-cols-2">
          <div className="rounded-xl border border-emerald-300/80 bg-emerald-50/70 p-4 dark:border-emerald-400/35 dark:bg-emerald-950/35">
            <h3 className="font-pixel mb-3 flex items-center gap-2 text-[11px] text-emerald-900 dark:text-emerald-200">
              <span className="flex h-5 w-5 items-center justify-center rounded bg-emerald-600 text-white dark:bg-emerald-500 dark:text-slate-950">
                <Check className="h-3 w-3" aria-hidden="true" />
              </span>
              Foods to Eat
            </h3>
            <ul className="space-y-2.5">
              {diet.eat.map((entry) => (
                <li
                  key={entry.item}
                  className="rounded-lg border border-emerald-200 bg-white/95 p-3 dark:border-emerald-400/20 dark:bg-slate-950/70"
                >
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {entry.item}
                    </span>
                    <span className="rounded border border-emerald-300 bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-800 dark:border-emerald-400/35 dark:bg-emerald-500/15 dark:text-emerald-200">
                      {entry.nutrient}
                    </span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                    {entry.benefit}
                  </p>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-xl border border-rose-300/80 bg-rose-50/70 p-4 dark:border-rose-400/35 dark:bg-rose-950/30">
            <h3 className="font-pixel mb-3 flex items-center gap-2 text-[11px] text-rose-900 dark:text-rose-200">
              <span className="flex h-5 w-5 items-center justify-center rounded bg-rose-600 text-white dark:bg-rose-500">
                <Ban className="h-3 w-3" aria-hidden="true" />
              </span>
              Foods to Avoid
            </h3>
            <ul className="space-y-2.5">
              {diet.avoid.map((entry) => (
                <li
                  key={entry.item}
                  className="rounded-lg border border-rose-200 bg-white/95 p-3 dark:border-rose-400/20 dark:bg-slate-950/70"
                >
                  <span className="block text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {entry.item}
                  </span>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                    {entry.reason}
                  </p>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Recovery Timeline */}
      <section className="pixel-card bg-white/90 p-5 backdrop-blur-md dark:bg-slate-900/80 sm:p-6">
        <div className="mb-5 flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-amber-400/50 bg-amber-100 text-amber-800 dark:border-amber-300/40 dark:bg-amber-500/20 dark:text-amber-200">
            <Milestone className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="font-pixel text-xs font-bold text-slate-900 dark:text-amber-200 sm:text-sm">
              Recovery Timeline
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Typical {prediction.condition.toLowerCase()} arc ({prediction.typical_duration})
            </p>
          </div>
        </div>

        <ol className="relative space-y-4 border-l-2 border-amber-400/60 pl-5 dark:border-amber-400/40 sm:ml-2">
          {recovery_timeline.map((stage, idx) => (
            <li key={stage.day} className="relative">
              <span
                className={`absolute -left-[29px] top-2 h-3.5 w-3.5 border-2 border-white dark:border-slate-950 ${
                  idx === 0
                    ? 'bg-amber-500 dark:bg-amber-400'
                    : idx === recovery_timeline.length - 1
                      ? 'bg-emerald-500 dark:bg-emerald-400'
                      : 'bg-sky-500 dark:bg-sky-400'
                }`}
                aria-hidden="true"
              />
              <div className="rounded-lg border border-slate-200 bg-slate-50/90 p-4 dark:border-slate-700/80 dark:bg-slate-950/65">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-pixel rounded bg-amber-400 px-2 py-0.5 text-[10px] font-bold text-slate-950">
                    {stage.day}
                  </span>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    {stage.phase}
                  </h3>
                  <span className="rounded border border-sky-300 bg-sky-50 px-2 py-0.5 text-[11px] font-semibold text-sky-800 dark:border-sky-400/35 dark:bg-sky-500/15 dark:text-sky-200">
                    Focus: {stage.focus}
                  </span>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-slate-700 dark:text-slate-200 sm:text-[13px]">
                  <span className="font-semibold text-amber-800 dark:text-amber-200">Expect:</span>{' '}
                  {stage.expectations}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-sky-800 dark:text-sky-200">
                  <span className="font-semibold text-sky-700 dark:text-sky-300">Tip:</span>{' '}
                  {stage.tip}
                </p>
              </div>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
