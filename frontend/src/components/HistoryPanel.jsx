import { AlertCircle, Clock, Database, RefreshCw, Trash2 } from 'lucide-react';
import { TIER_STYLES } from '../lib/config';

export default function HistoryPanel({
  items,
  loading,
  error,
  deletingId,
  onRefresh,
  onDelete,
}) {
  return (
    <section
      aria-labelledby="history-heading"
      className="pixel-card bg-white/90 p-5 backdrop-blur-md dark:bg-slate-900/80 sm:p-6"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-300 bg-slate-100 text-amber-700 dark:border-slate-600/80 dark:bg-slate-800 dark:text-amber-200">
            <Database className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2
              id="history-heading"
              className="font-pixel text-xs font-bold text-slate-900 dark:text-amber-200 sm:text-sm"
            >
              Check-In History (SQLite)
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Real saved rows from{' '}
              <code className="rounded bg-sky-50 px-1 text-sky-700 dark:bg-slate-800 dark:text-sky-300">
                GET /history
              </code>
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onRefresh}
          disabled={loading}
          className="font-pixel pixel-btn inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-[10px] text-slate-700 transition hover:border-amber-400 hover:bg-amber-50 disabled:opacity-50 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-amber-300/50 dark:hover:text-amber-100"
        >
          <RefreshCw className={`h-3 w-3 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {error && (
        <div className="mb-4 flex items-start gap-2 rounded-lg border border-rose-300 bg-rose-50 p-3 text-xs text-rose-900 dark:border-rose-400/50 dark:bg-rose-950/60 dark:text-rose-100">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-300" />
          <span>{error}</span>
        </div>
      )}

      {!error && !loading && items.length === 0 && (
        <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50/80 px-4 py-8 text-center dark:border-slate-700 dark:bg-slate-950/55">
          <Clock className="mx-auto h-6 w-6 text-slate-400 dark:text-slate-500" />
          <p className="mt-2 text-sm font-semibold text-slate-800 dark:text-slate-200">
            No saved check-ins yet
          </p>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Submit a check-in above to store it in{' '}
            <code className="rounded bg-white px-1 text-sky-700 dark:bg-slate-800 dark:text-sky-300">
              triage_history.db
            </code>
            .
          </p>
        </div>
      )}

      {items.length > 0 && (
        <ul className="space-y-2.5">
          {items.map((item) => {
            const style = TIER_STYLES[item.triage_tier] || TIER_STYLES.GREEN;
            return (
              <li
                key={item.id}
                className="flex flex-col gap-2 rounded-lg border border-slate-200 bg-slate-50/80 p-3.5 transition hover:border-amber-300 hover:bg-white dark:border-slate-700/80 dark:bg-slate-950/65 dark:hover:border-amber-300/35 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`font-pixel rounded px-2 py-0.5 text-[9px] font-bold ${style.pill}`}>
                      {item.triage_tier}
                    </span>
                    <span className="text-sm font-bold text-slate-900 dark:text-slate-100">
                      {item.predicted_condition}
                    </span>
                    <span className="text-xs font-semibold text-amber-700 dark:text-amber-300">
                      {Number(item.confidence).toFixed(1)}%
                    </span>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400">
                      {item.duration_days} {item.duration_days === 1 ? 'day' : 'days'}
                    </span>
                  </div>

                  <p className="mt-1 truncate text-xs text-slate-600 dark:text-slate-300">
                    {item.symptoms.length > 0
                      ? item.symptoms.join(', ')
                      : item.free_text || 'No symptoms listed'}
                  </p>

                  <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                    <span>
                      #{item.id} · {new Date(item.created_at).toLocaleString()}
                    </span>
                    {item.location_name && (
                      <span className="text-sky-700 dark:text-sky-300">{item.location_name}</span>
                    )}
                    {item.low_humidity_trigger && (
                      <span className="font-semibold text-amber-700 dark:text-amber-300">
                        Low Humidity
                      </span>
                    )}
                    {item.high_aqi_trigger && (
                      <span className="font-semibold text-rose-700 dark:text-rose-300">
                        High AQI
                      </span>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onDelete(item.id)}
                  disabled={deletingId === item.id}
                  aria-label={`Delete check-in ${item.id}`}
                  className="font-pixel inline-flex shrink-0 items-center justify-center gap-1 self-end rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-[9px] text-slate-700 transition hover:border-rose-400 hover:bg-rose-50 hover:text-rose-700 disabled:opacity-50 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-rose-400/60 dark:hover:bg-rose-950/60 dark:hover:text-rose-200 sm:self-center"
                >
                  <Trash2 className="h-3 w-3" />
                  {deletingId === item.id ? 'Removing' : 'Delete'}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
