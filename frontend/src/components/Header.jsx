import { AlertTriangle, CheckCircle2, ServerOff, Snowflake } from 'lucide-react';
import { TIER_STYLES } from '../lib/config';

export default function Header({
  backendStatus,
  activeTier,
  snowEnabled,
  onToggleSnow,
  theme,
  onToggleTheme,
}) {
  const tierStyle = activeTier ? TIER_STYLES[activeTier] : null;
  const isNight = theme === 'night';

  return (
    <header className="theme-surface sticky top-0 z-30 border-b border-sky-200/80 bg-white/85 backdrop-blur-md dark:border-amber-400/20 dark:bg-slate-950/75">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-3">
          <div className="theme-surface flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border-2 border-sky-400/70 bg-gradient-to-br from-sky-100 via-white to-amber-100 text-sky-700 shadow-sm dark:border-amber-300/60 dark:from-amber-500/25 dark:via-slate-900 dark:to-sky-500/25 dark:text-amber-200 dark:shadow-[0_0_16px_rgba(245,158,11,0.22)]">
            <Snowflake className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h1 className="font-pixel truncate text-sm font-bold text-slate-900 dark:text-amber-200 sm:text-base">
              WinterTriage <span className="text-sky-600 dark:text-sky-300">AI</span>
            </h1>
            <p className="truncate text-[11px] font-medium text-slate-500 dark:text-slate-400">
              FastAPI · RandomForest · Live Open-Meteo &amp; SQLite
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Customization Control 1: Cozy Night / Snowy Day Theme Toggle */}
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={isNight ? 'Switch to Snowy Day mode' : 'Switch to Cozy Night mode'}
            aria-pressed={!isNight}
            className={`font-pixel pixel-btn inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[10px] transition ${
              isNight
                ? 'border-amber-300/60 bg-amber-500/20 text-amber-100 hover:bg-amber-500/30'
                : 'border-amber-400/80 bg-amber-100 text-amber-950 hover:bg-amber-200'
            }`}
          >
            <span aria-hidden="true">{isNight ? '🌙' : '☀️'}</span>
            {isNight ? 'Cozy Night' : 'Snowy Day'}
          </button>

          {/* Customization Control 2: Cozy Snow Toggle */}
          <button
            type="button"
            onClick={onToggleSnow}
            aria-pressed={snowEnabled}
            className={`font-pixel pixel-btn inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[10px] transition ${
              snowEnabled
                ? 'border-sky-400/70 bg-sky-100 text-sky-900 hover:bg-sky-200 dark:border-sky-300/60 dark:bg-sky-500/20 dark:text-sky-100 dark:hover:bg-sky-500/30'
                : 'border-slate-300 bg-slate-100 text-slate-600 hover:border-sky-400 dark:border-slate-600/80 dark:bg-slate-800/80 dark:text-slate-300 dark:hover:border-amber-300/50 dark:hover:text-amber-100'
            }`}
          >
            <span aria-hidden="true">❄️</span>
            Cozy Snow: {snowEnabled ? 'ON' : 'OFF'}
          </button>

          <span
            className={`font-pixel hidden items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[10px] sm:inline-flex ${
              backendStatus === 'online'
                ? 'border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-400/50 dark:bg-emerald-500/15 dark:text-emerald-200'
                : backendStatus === 'offline'
                  ? 'border-rose-300 bg-rose-50 text-rose-800 dark:border-rose-400/55 dark:bg-rose-500/20 dark:text-rose-200'
                  : 'border-slate-300 bg-slate-100 text-slate-600 dark:border-slate-600 dark:bg-slate-800/80 dark:text-slate-300'
            }`}
          >
            {backendStatus === 'online' ? (
              <CheckCircle2 className="h-3 w-3 text-emerald-600 dark:text-emerald-300" aria-hidden="true" />
            ) : backendStatus === 'offline' ? (
              <ServerOff className="h-3 w-3 text-rose-600 dark:text-rose-300" aria-hidden="true" />
            ) : (
              <span className="h-2 w-2 animate-pulse rounded-full bg-amber-500 dark:bg-amber-300" aria-hidden="true" />
            )}
            {backendStatus === 'online'
              ? 'API LIVE'
              : backendStatus === 'offline'
                ? 'API OFF'
                : 'SYNCING'}
          </span>

          {tierStyle && (
            <a
              href="#triage-result"
              className={`font-pixel pixel-btn inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[10px] ${tierStyle.badgeBg} ${tierStyle.badgeText}`}
            >
              {activeTier === 'RED' && <AlertTriangle className="h-3 w-3" aria-hidden="true" />}
              <span className="hidden md:inline">{activeTier} TIER</span>
              <span className="md:hidden">{activeTier}</span>
            </a>
          )}
        </div>
      </div>
    </header>
  );
}
