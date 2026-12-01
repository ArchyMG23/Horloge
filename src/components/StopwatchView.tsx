import { Flag, Pause, Play, RotateCcw, TrendingDown, TrendingUp } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useClock } from '../context/ClockContext';
import { formatStopwatchMs } from '../utils/time';

export function StopwatchView() {
  const {
    swRunning,
    getStopwatchElapsedMs,
    swLaps,
    startStopwatch,
    pauseStopwatch,
    resetStopwatch,
    recordLap,
  } = useClock();

  const [displayMs, setDisplayMs] = useState<number>(() => getStopwatchElapsedMs());

  useEffect(() => {
    setDisplayMs(getStopwatchElapsedMs());
    if (!swRunning) return;

    let rafId: number;
    const update = () => {
      setDisplayMs(getStopwatchElapsedMs());
      rafId = requestAnimationFrame(update);
    };
    rafId = requestAnimationFrame(update);

    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        setDisplayMs(getStopwatchElapsedMs());
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      cancelAnimationFrame(rafId);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [swRunning, getStopwatchElapsedMs]);

  const formatted = formatStopwatchMs(displayMs);
  const hasStarted = displayMs > 0 || swLaps.length > 0;

  let fastestLapId: string | null = null;
  let slowestLapId: string | null = null;
  if (swLaps.length >= 2) {
    let min = Infinity;
    let max = -Infinity;
    for (const lap of swLaps) {
      if (lap.lapTimeMs < min) {
        min = lap.lapTimeMs;
        fastestLapId = lap.id;
      }
      if (lap.lapTimeMs > max) {
        max = lap.lapTimeMs;
        slowestLapId = lap.id;
      }
    }
  }

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <section
        aria-label="Chronomètre"
        className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--surface)] px-6 py-10 sm:px-12 sm:py-14 flex flex-col items-center text-center"
        style={{ boxShadow: 'var(--shadow-card)' }}
      >
        <p className="text-xs font-medium text-[var(--text-secondary)] mb-4">
          Mesure haute précision · performance.now()
        </p>

        <div
          className="font-clock-mono font-light tracking-tight text-[var(--text-primary)] tabular-nums select-none flex items-baseline justify-center"
          style={{ fontSize: 'clamp(2.35rem, 7.5vw, 5.5rem)' }}
        >
          <span>{formatted.hours}</span>
          <span className="opacity-35 mx-0.5 sm:mx-1">:</span>
          <span>{formatted.minutes}</span>
          <span className="opacity-35 mx-0.5 sm:mx-1">:</span>
          <span>{formatted.seconds}</span>
          <span className="text-[var(--accent)] mx-0.5">.</span>
          <span
            className="text-[var(--text-secondary)] font-normal"
            style={{ fontSize: 'clamp(1.35rem, 4vw, 2.75rem)' }}
          >
            {formatted.millis}
          </span>
        </div>

        {/* Action Buttons */}
        <div className="mt-10 flex flex-wrap items-center justify-center gap-3 sm:gap-4">
          {!swRunning ? (
            <button
              type="button"
              onClick={startStopwatch}
              className="min-h-[48px] px-7 py-3 rounded-2xl bg-[var(--accent)] text-white dark:text-[#101114] text-sm font-semibold transition-opacity hover:opacity-90 flex items-center gap-2 whitespace-nowrap shrink-0"
            >
              <Play className="w-4 h-4 fill-current" />
              {hasStarted ? 'Reprendre' : 'Démarrer'}
            </button>
          ) : (
            <button
              type="button"
              onClick={pauseStopwatch}
              className="min-h-[48px] px-7 py-3 rounded-2xl bg-[var(--surface-muted)] text-[var(--text-primary)] border border-[var(--border-subtle)] text-sm font-semibold hover:opacity-90 transition-opacity flex items-center gap-2 whitespace-nowrap shrink-0"
            >
              <Pause className="w-4 h-4 fill-current" />
              Pause
            </button>
          )}

          <button
            type="button"
            onClick={recordLap}
            disabled={!swRunning}
            className="min-h-[48px] px-5 py-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--surface-muted)] disabled:opacity-40 disabled:cursor-not-allowed transition-colors flex items-center gap-2 whitespace-nowrap shrink-0"
          >
            <Flag className="w-4 h-4" />
            Tour
          </button>

          <button
            type="button"
            onClick={resetStopwatch}
            disabled={!hasStarted && !swRunning}
            className="min-h-[48px] px-5 py-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-muted)] disabled:opacity-40 disabled:cursor-not-allowed transition-colors flex items-center gap-2 whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-4 h-4" />
            Réinitialiser
          </button>
        </div>
      </section>

      {/* Laps List */}
      <section
        aria-label="Liste des tours"
        className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface)] overflow-hidden"
        style={{ boxShadow: 'var(--shadow-soft)' }}
      >
        <div className="px-6 py-4 border-b border-[var(--border-subtle)] flex items-center justify-between">
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">
            Tours enregistrés
          </h2>
          <span className="text-xs text-[var(--text-secondary)] tabular-nums">
            {swLaps.length} {swLaps.length > 1 ? 'tours' : 'tour'}
          </span>
        </div>

        {swLaps.length === 0 ? (
          <div className="px-6 py-10 text-center text-sm text-[var(--text-secondary)]">
            Appuyez sur <span className="font-medium text-[var(--text-primary)]">Tour</span> pendant le chronométrage pour enregistrer des temps intermédiaires.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[var(--border-subtle)] text-xs text-[var(--text-secondary)]">
                  <th className="py-3 px-6 font-medium">Tour</th>
                  <th className="py-3 px-4 font-medium text-right">Temps du tour</th>
                  <th className="py-3 px-4 font-medium text-right">Temps total</th>
                  <th className="py-3 px-6 font-medium text-right">Comparaison</th>
                </tr>
              </thead>
              <tbody>
                {swLaps.map((lap) => {
                  const isFastest = lap.id === fastestLapId;
                  const isSlowest = lap.id === slowestLapId;
                  const lt = formatStopwatchMs(lap.lapTimeMs);
                  const tt = formatStopwatchMs(lap.totalTimeMs);

                  return (
                    <tr
                      key={lap.id}
                      className={`border-b last:border-b-0 border-[var(--border-subtle)] text-sm transition-colors ${
                        isFastest
                          ? 'bg-emerald-500/8'
                          : isSlowest
                          ? 'bg-amber-500/8'
                          : 'hover:bg-[var(--surface-elevated)]'
                      }`}
                    >
                      <td className="py-3.5 px-6 font-medium text-[var(--text-primary)] tabular-nums">
                        Tour {lap.lapNumber}
                      </td>
                      <td
                        className={`py-3.5 px-4 text-right font-clock-mono tabular-nums ${
                          isFastest
                            ? 'text-emerald-600 dark:text-emerald-400 font-semibold'
                            : isSlowest
                            ? 'text-amber-600 dark:text-amber-400 font-semibold'
                            : 'text-[var(--text-primary)]'
                        }`}
                      >
                        {lt.hours}:{lt.minutes}:{lt.seconds}.{lt.millis}
                      </td>
                      <td className="py-3.5 px-4 text-right font-clock-mono tabular-nums text-[var(--text-secondary)]">
                        {tt.hours}:{tt.minutes}:{tt.seconds}.{tt.millis}
                      </td>
                      <td className="py-3.5 px-6 text-right">
                        {isFastest && (
                          <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-600 dark:text-emerald-400">
                            <TrendingUp className="w-3.5 h-3.5" />
                            Meilleur
                          </span>
                        )}
                        {isSlowest && (
                          <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-600 dark:text-amber-400">
                            <TrendingDown className="w-3.5 h-3.5" />
                            Plus lent
                          </span>
                        )}
                        {!isFastest && !isSlowest && (
                          <span className="text-xs text-[var(--text-secondary)]">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
