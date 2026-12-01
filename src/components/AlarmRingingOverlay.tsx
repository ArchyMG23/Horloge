import { AlarmClock, Bell, Clock } from 'lucide-react';
import { useClock } from '../context/ClockContext';
import { pad2 } from '../utils/time';

export function AlarmRingingOverlay() {
  const {
    ringingAlarm,
    snoozeRingingAlarm,
    dismissRingingAlarm,
    timerCompleted,
    dismissTimerCompleted,
    settings,
  } = useClock();

  if (!ringingAlarm && !timerCompleted) return null;

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/70 backdrop-blur-md"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="ringing-title"
    >
      <div
        className="w-full max-w-md rounded-3xl border border-[var(--border-subtle)] bg-[var(--surface)] p-8 text-center"
        style={{ boxShadow: 'var(--shadow-card)' }}
      >
        <div className="mx-auto w-16 h-16 rounded-2xl bg-[var(--accent-soft)] text-[var(--accent)] flex items-center justify-center mb-5">
          {ringingAlarm ? (
            <AlarmClock className="w-8 h-8" />
          ) : (
            <Bell className="w-8 h-8" />
          )}
        </div>

        {ringingAlarm ? (
          <>
            <div className="text-5xl font-light tracking-tight tabular-nums text-[var(--text-primary)]">
              {pad2(ringingAlarm.hour)}:{pad2(ringingAlarm.minute)}
            </div>
            <h2
              id="ringing-title"
              className="mt-3 text-lg font-semibold text-[var(--text-primary)]"
            >
              {ringingAlarm.label || 'Alarme'}
            </h2>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              L'alarme sonne actuellement
            </p>

            <div className="mt-8 flex flex-col sm:flex-row items-center gap-3">
              <button
                type="button"
                onClick={snoozeRingingAlarm}
                className="w-full min-h-[48px] px-5 py-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--surface-muted)] transition-colors flex items-center justify-center gap-2"
              >
                <Clock className="w-4 h-4" />
                Répéter ({settings.snoozeDurationMinutes} min)
              </button>
              <button
                type="button"
                onClick={dismissRingingAlarm}
                className="w-full min-h-[48px] px-5 py-3 rounded-2xl bg-[var(--accent)] text-white dark:text-[#101114] text-sm font-semibold hover:opacity-90 transition-opacity"
              >
                Arrêter
              </button>
            </div>
          </>
        ) : (
          <>
            <div className="text-4xl font-light tracking-tight tabular-nums text-[var(--text-primary)]">
              00:00:00
            </div>
            <h2
              id="ringing-title"
              className="mt-3 text-lg font-semibold text-[var(--text-primary)]"
            >
              Minuteur terminé
            </h2>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              Votre décompte est arrivé à zéro.
            </p>

            <div className="mt-8">
              <button
                type="button"
                onClick={dismissTimerCompleted}
                className="w-full min-h-[48px] px-5 py-3 rounded-2xl bg-[var(--accent)] text-white dark:text-[#101114] text-sm font-semibold hover:opacity-90 transition-opacity"
              >
                Arrêter la sonnerie
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
