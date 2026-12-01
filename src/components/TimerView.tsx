import { Bell, Pause, Play, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { useState } from 'react';
import { ALERT_SOUNDS, soundEngine } from '../audio/soundEngine';
import { useClock } from '../context/ClockContext';
import { AlertSoundId } from '../types/clock';
import { formatTimerSeconds } from '../utils/time';

const TIMER_PRESETS = [
  { label: '1 min', seconds: 60 },
  { label: '5 min', seconds: 300 },
  { label: '10 min', seconds: 600 },
  { label: '15 min', seconds: 900 },
  { label: '25 min', seconds: 1500 },
  { label: '30 min', seconds: 1800 },
  { label: '60 min', seconds: 3600 },
];

export function TimerView() {
  const {
    timerDurationSec,
    timerRemainingMs,
    timerRunning,
    timerCompleted,
    setTimerPreset,
    setCustomTimerSeconds,
    startTimer,
    pauseTimer,
    resetTimer,
    dismissTimerCompleted,
    settings,
    updateSettings,
  } = useClock();

  const totalRemainingSec = timerRemainingMs / 1000;
  const formatted = formatTimerSeconds(totalRemainingSec);

  const [inputH, setInputH] = useState<string>(() =>
    String(Math.floor(timerDurationSec / 3600))
  );
  const [inputM, setInputM] = useState<string>(() =>
    String(Math.floor((timerDurationSec % 3600) / 60))
  );
  const [inputS, setInputS] = useState<string>(() =>
    String(timerDurationSec % 60)
  );

  const syncInputsFromSeconds = (sec: number) => {
    setInputH(String(Math.floor(sec / 3600)));
    setInputM(String(Math.floor((sec % 3600) / 60)));
    setInputS(String(sec % 60));
  };

  const applyCustomInputs = (hStr: string, mStr: string, sStr: string) => {
    const h = Math.max(0, Math.min(23, parseInt(hStr || '0', 10) || 0));
    const m = Math.max(0, Math.min(59, parseInt(mStr || '0', 10) || 0));
    const s = Math.max(0, Math.min(59, parseInt(sStr || '0', 10) || 0));
    const total = h * 3600 + m * 60 + s;
    if (total > 0) {
      setCustomTimerSeconds(total);
    }
  };

  const progress =
    timerDurationSec > 0
      ? Math.max(0, Math.min(1, timerRemainingMs / (timerDurationSec * 1000)))
      : 0;

  const radius = 128;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - progress);

  const isIdleAtFull =
    !timerRunning &&
    !timerCompleted &&
    Math.abs(timerRemainingMs - timerDurationSec * 1000) < 50;

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <section
        aria-label="Minuteur"
        className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--surface)] px-6 py-10 sm:px-12 flex flex-col items-center text-center"
        style={{ boxShadow: 'var(--shadow-card)' }}
      >
        {/* Circular Progress Ring */}
        <div className="relative w-[min(72vw,280px)] h-[min(72vw,280px)] sm:w-[300px] sm:h-[300px] flex items-center justify-center">
          <svg
            viewBox="0 0 300 300"
            className="w-full h-full -rotate-90"
            aria-hidden="true"
          >
            <circle
              cx="150"
              cy="150"
              r={radius}
              fill="none"
              stroke="var(--border-subtle)"
              strokeWidth="8"
            />
            <circle
              cx="150"
              cy="150"
              r={radius}
              fill="none"
              stroke="var(--accent)"
              strokeWidth="8"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              style={{ transition: 'stroke-dashoffset 120ms linear' }}
            />
          </svg>

          <div className="absolute inset-0 flex flex-col items-center justify-center px-4">
            <div className="text-4xl sm:text-5xl font-light tracking-tight tabular-nums text-[var(--text-primary)]">
              {formatted.hours}:{formatted.minutes}:{formatted.seconds}
            </div>
            <div className="text-xs text-[var(--text-secondary)] mt-2 tabular-nums">
              {timerCompleted
                ? 'Temps écoulé'
                : timerRunning
                ? 'En cours'
                : `Durée : ${Math.floor(timerDurationSec / 60)} min${
                    timerDurationSec % 60 > 0 ? ` ${timerDurationSec % 60} s` : ''
                  }`}
            </div>
          </div>
        </div>

        {/* Custom H / M / S Inputs when idle */}
        {!timerRunning && (
          <div className="mt-6 flex items-center justify-center gap-2 sm:gap-3">
            <label className="flex flex-col items-center gap-1">
              <span className="text-[11px] text-[var(--text-secondary)]">Heures</span>
              <input
                type="number"
                min={0}
                max={23}
                value={inputH}
                onChange={(e) => {
                  setInputH(e.target.value);
                  applyCustomInputs(e.target.value, inputM, inputS);
                }}
                className="w-16 h-11 text-center rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] text-base font-medium tabular-nums text-[var(--text-primary)]"
              />
            </label>
            <span className="text-lg text-[var(--text-secondary)] mt-5">:</span>
            <label className="flex flex-col items-center gap-1">
              <span className="text-[11px] text-[var(--text-secondary)]">Minutes</span>
              <input
                type="number"
                min={0}
                max={59}
                value={inputM}
                onChange={(e) => {
                  setInputM(e.target.value);
                  applyCustomInputs(inputH, e.target.value, inputS);
                }}
                className="w-16 h-11 text-center rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] text-base font-medium tabular-nums text-[var(--text-primary)]"
              />
            </label>
            <span className="text-lg text-[var(--text-secondary)] mt-5">:</span>
            <label className="flex flex-col items-center gap-1">
              <span className="text-[11px] text-[var(--text-secondary)]">Secondes</span>
              <input
                type="number"
                min={0}
                max={59}
                value={inputS}
                onChange={(e) => {
                  setInputS(e.target.value);
                  applyCustomInputs(inputH, inputM, e.target.value);
                }}
                className="w-16 h-11 text-center rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] text-base font-medium tabular-nums text-[var(--text-primary)]"
              />
            </label>
          </div>
        )}

        {/* Controls */}
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          {timerCompleted ? (
            <button
              type="button"
              onClick={dismissTimerCompleted}
              className="min-h-[48px] px-7 py-3 rounded-2xl bg-[var(--accent)] text-white dark:text-[#101114] text-sm font-semibold flex items-center gap-2 whitespace-nowrap shrink-0"
            >
              <Bell className="w-4 h-4" />
              Arrêter la sonnerie
            </button>
          ) : !timerRunning ? (
            <button
              type="button"
              onClick={startTimer}
              disabled={timerRemainingMs <= 0}
              className="min-h-[48px] px-7 py-3 rounded-2xl bg-[var(--accent)] text-white dark:text-[#101114] text-sm font-semibold hover:opacity-90 disabled:opacity-40 transition-opacity flex items-center gap-2 whitespace-nowrap shrink-0"
            >
              <Play className="w-4 h-4 fill-current" />
              {isIdleAtFull ? 'Démarrer' : 'Reprendre'}
            </button>
          ) : (
            <button
              type="button"
              onClick={pauseTimer}
              className="min-h-[48px] px-7 py-3 rounded-2xl bg-[var(--surface-muted)] border border-[var(--border-subtle)] text-[var(--text-primary)] text-sm font-semibold hover:opacity-90 transition-opacity flex items-center gap-2 whitespace-nowrap shrink-0"
            >
              <Pause className="w-4 h-4 fill-current" />
              Pause
            </button>
          )}

          <button
            type="button"
            onClick={resetTimer}
            className="min-h-[48px] px-5 py-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-muted)] transition-colors flex items-center gap-2 whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-4 h-4" />
            Réinitialiser
          </button>
        </div>
      </section>

      {/* Presets & Completion Sound */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <section
          className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface)] p-5"
          style={{ boxShadow: 'var(--shadow-soft)' }}
        >
          <h2 className="text-sm font-semibold text-[var(--text-primary)] mb-3">
            Préréglages rapides
          </h2>
          <div className="flex flex-wrap gap-2">
            {TIMER_PRESETS.map((preset) => {
              const selected =
                timerDurationSec === preset.seconds && !timerRunning;
              return (
                <button
                  key={preset.seconds}
                  type="button"
                  onClick={() => {
                    setTimerPreset(preset.seconds);
                    syncInputsFromSeconds(preset.seconds);
                  }}
                  className={`min-h-[40px] px-3.5 py-2 rounded-xl border text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    selected
                      ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--text-primary)]'
                      : 'border-[var(--border-subtle)] bg-[var(--surface-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>
        </section>

        <section
          className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface)] p-5 flex flex-col justify-between gap-4"
          style={{ boxShadow: 'var(--shadow-soft)' }}
        >
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                Signal de fin
              </h2>
              <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                Sonnerie jouée à la fin du décompte
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                updateSettings({ timerSoundEnabled: !settings.timerSoundEnabled })
              }
              aria-pressed={settings.timerSoundEnabled}
              className={`min-h-[40px] px-3.5 py-2 rounded-xl border text-xs font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                settings.timerSoundEnabled
                  ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--text-primary)]'
                  : 'border-[var(--border-subtle)] text-[var(--text-secondary)]'
              }`}
            >
              {settings.timerSoundEnabled ? (
                <>
                  <Volume2 className="w-3.5 h-3.5" /> Activé
                </>
              ) : (
                <>
                  <VolumeX className="w-3.5 h-3.5" /> Silencieux
                </>
              )}
            </button>
          </div>

          <div className="flex items-center gap-2">
            <select
              value={settings.timerSound}
              onChange={(e) => {
                const next = e.target.value as AlertSoundId;
                updateSettings({ timerSound: next });
                soundEngine.playAlertPattern(
                  next,
                  settings.masterVolume,
                  settings.isMuted
                );
              }}
              aria-label="Choisir la sonnerie du minuteur"
              className="flex-1 h-10 px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] text-sm text-[var(--text-primary)]"
            >
              {ALERT_SOUNDS.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() =>
                soundEngine.playAlertPattern(
                  settings.timerSound,
                  settings.masterVolume,
                  settings.isMuted
                )
              }
              className="min-h-[40px] px-3.5 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--surface-muted)] transition-colors whitespace-nowrap shrink-0"
            >
              Tester
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
