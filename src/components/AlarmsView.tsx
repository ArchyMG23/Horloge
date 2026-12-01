import { AlarmClock, Edit3, Info, Plus, Trash2, Volume2, X } from 'lucide-react';
import { useState } from 'react';
import { ALERT_SOUNDS, soundEngine } from '../audio/soundEngine';
import { useClock } from '../context/ClockContext';
import { AlarmItem, AlarmRepeatMode, AlertSoundId } from '../types/clock';
import {
  describeAlarmRepeat,
  findNextAlarm,
  formatDurationFrench,
  formatShortDateFrench,
  pad2,
} from '../utils/time';

const ORDERED_WEEKDAYS = [
  { day: 1, short: 'Lun', full: 'Lundi' },
  { day: 2, short: 'Mar', full: 'Mardi' },
  { day: 3, short: 'Mer', full: 'Mercredi' },
  { day: 4, short: 'Jeu', full: 'Jeudi' },
  { day: 5, short: 'Ven', full: 'Vendredi' },
  { day: 6, short: 'Sam', full: 'Samedi' },
  { day: 0, short: 'Dim', full: 'Dimanche' },
];

export function AlarmsView() {
  const {
    now,
    alarms,
    addAlarm,
    updateAlarm,
    deleteAlarm,
    toggleAlarm,
    settings,
    updateSettings,
  } = useClock();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formHour, setFormHour] = useState(7);
  const [formMinute, setFormMinute] = useState(0);
  const [formLabel, setFormLabel] = useState('Réveil');
  const [formRepeatMode, setFormRepeatMode] = useState<AlarmRepeatMode>('daily');
  const [formRepeatDays, setFormRepeatDays] = useState<number[]>([1, 2, 3, 4, 5]);
  const [formSound, setFormSound] = useState<AlertSoundId>(settings.alarmSound);

  const nextAlarm = findNextAlarm(alarms, now);

  const openCreateModal = () => {
    setEditingId(null);
    setFormHour(7);
    setFormMinute(30);
    setFormLabel('Réveil');
    setFormRepeatMode('once');
    setFormRepeatDays([1, 2, 3, 4, 5]);
    setFormSound(settings.alarmSound);
    setIsModalOpen(true);
  };

  const openEditModal = (alarm: AlarmItem) => {
    setEditingId(alarm.id);
    setFormHour(alarm.hour);
    setFormMinute(alarm.minute);
    setFormLabel(alarm.label);
    setFormRepeatMode(alarm.repeatMode);
    setFormRepeatDays(
      alarm.repeatDays.length > 0 ? alarm.repeatDays : [1, 2, 3, 4, 5]
    );
    setFormSound(alarm.sound);
    setIsModalOpen(true);
  };

  const toggleFormDay = (day: number) => {
    setFormRepeatDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
    );
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const effectiveMode: AlarmRepeatMode =
      formRepeatMode === 'custom' && formRepeatDays.length === 0
        ? 'once'
        : formRepeatMode === 'custom' && formRepeatDays.length === 7
        ? 'daily'
        : formRepeatMode;

    const payload: Omit<AlarmItem, 'id'> = {
      hour: Math.max(0, Math.min(23, formHour)),
      minute: Math.max(0, Math.min(59, formMinute)),
      label: formLabel.trim() || 'Alarme',
      enabled: true,
      repeatMode: effectiveMode,
      repeatDays: effectiveMode === 'custom' ? formRepeatDays : [],
      sound: formSound,
      snoozeUntil: null,
    };

    if (editingId) {
      updateAlarm(editingId, payload);
    } else {
      addAlarm(payload);
    }
    setIsModalOpen(false);
  };

  const sortedAlarms = [...alarms].sort((a, b) => {
    if (a.hour !== b.hour) return a.hour - b.hour;
    return a.minute - b.minute;
  });

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Header & Next Alarm Summary */}
      <section
        className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--surface)] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        style={{ boxShadow: 'var(--shadow-card)' }}
      >
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-2xl bg-[var(--accent-soft)] text-[var(--accent)] flex items-center justify-center shrink-0">
            <AlarmClock className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-[var(--text-primary)]">
              {nextAlarm
                ? `Prochaine alarme à ${pad2(nextAlarm.triggerDate.getHours())}:${pad2(
                    nextAlarm.triggerDate.getMinutes()
                  )}`
                : 'Aucune alarme programmée'}
            </h2>
            <p className="text-sm text-[var(--text-secondary)] mt-0.5">
              {nextAlarm
                ? `${nextAlarm.isSnooze ? 'Rappel · ' : ''}${
                    nextAlarm.alarm.label
                  } · ${formatShortDateFrench(
                    nextAlarm.triggerDate
                  )} · dans ${formatDurationFrench(nextAlarm.deltaMs)}`
                : 'Activez une alarme existante ou créez-en une nouvelle.'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[var(--accent)] text-white dark:text-[#101114] text-sm font-semibold hover:opacity-90 transition-opacity flex items-center justify-center gap-2 whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          Nouvelle alarme
        </button>
      </section>

      {/* Snooze quick config */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-1">
        <span className="text-xs font-medium text-[var(--text-secondary)]">
          Durée du rappel (Snooze)
        </span>
        <div className="flex items-center gap-1.5">
          {[5, 9, 10, 15].map((mins) => (
            <button
              key={mins}
              type="button"
              onClick={() => updateSettings({ snoozeDurationMinutes: mins })}
              className={`min-h-[34px] px-3 py-1 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                settings.snoozeDurationMinutes === mins
                  ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--text-primary)]'
                  : 'border-[var(--border-subtle)] bg-[var(--surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {mins} min
            </button>
          ))}
        </div>
      </div>

      {/* Alarms List */}
      <section
        aria-label="Liste des alarmes"
        className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface)] divide-y divide-[var(--border-subtle)]"
        style={{ boxShadow: 'var(--shadow-soft)' }}
      >
        {sortedAlarms.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm text-[var(--text-secondary)]">
              Vous n'avez aucune alarme enregistrée.
            </p>
            <button
              type="button"
              onClick={openCreateModal}
              className="mt-4 min-h-[42px] px-4 py-2 rounded-xl border border-[var(--border-subtle)] text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--surface-muted)] transition-colors"
            >
              Créer ma première alarme
            </button>
          </div>
        ) : (
          sortedAlarms.map((alarm) => {
            const soundLabel =
              ALERT_SOUNDS.find((s) => s.id === alarm.sound)?.label ?? 'Carillon doux';
            return (
              <div
                key={alarm.id}
                className="p-5 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="min-w-0">
                  <div className="flex items-baseline gap-3">
                    <span
                      className={`text-3xl sm:text-4xl font-light tracking-tight tabular-nums ${
                        alarm.enabled
                          ? 'text-[var(--text-primary)]'
                          : 'text-[var(--text-secondary)] opacity-60'
                      }`}
                    >
                      {pad2(alarm.hour)}:{pad2(alarm.minute)}
                    </span>
                    <span
                      className={`text-sm font-medium truncate ${
                        alarm.enabled
                          ? 'text-[var(--text-primary)]'
                          : 'text-[var(--text-secondary)]'
                      }`}
                    >
                      {alarm.label || 'Alarme'}
                    </span>
                  </div>
                  <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[var(--text-secondary)]">
                    <span>{describeAlarmRepeat(alarm)}</span>
                    <span aria-hidden="true">·</span>
                    <span>{soundLabel}</span>
                    {alarm.snoozeUntil && alarm.snoozeUntil > now.getTime() && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-[var(--accent)] font-medium">
                          Rappel prévu à{' '}
                          {pad2(new Date(alarm.snoozeUntil).getHours())}:
                          {pad2(new Date(alarm.snoozeUntil).getMinutes())}
                        </span>
                      </>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => openEditModal(alarm)}
                    aria-label={`Modifier l'alarme ${alarm.label}`}
                    className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-muted)] transition-colors"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteAlarm(alarm.id)}
                    aria-label={`Supprimer l'alarme ${alarm.label}`}
                    className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-red-500 hover:bg-[var(--surface-muted)] transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>

                  {/* Apple-style toggle switch */}
                  <button
                    type="button"
                    role="switch"
                    aria-checked={alarm.enabled}
                    aria-label={
                      alarm.enabled
                        ? `Désactiver ${alarm.label}`
                        : `Activer ${alarm.label}`
                    }
                    onClick={() => toggleAlarm(alarm.id)}
                    className={`ml-2 relative inline-flex h-7 w-12 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ${
                      alarm.enabled
                        ? 'bg-[var(--accent)]'
                        : 'bg-[var(--surface-muted)]'
                    }`}
                  >
                    <span
                      className={`pointer-events-none inline-block h-6 w-6 transform rounded-full bg-white shadow transition duration-200 ${
                        alarm.enabled ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </section>

      {/* Honest Browser Limitation Notice */}
      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface)] p-4 flex items-start gap-3 text-xs text-[var(--text-secondary)]">
        <Info className="w-4 h-4 text-[var(--accent)] shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          <strong className="font-medium text-[var(--text-primary)]">
            Limitation du navigateur :
          </strong>{' '}
          les alarmes fonctionnent tant que cet onglet reste ouvert et que l'appareil ne passe pas en veille prolongée. Un onglet fermé ou un ordinateur éteint ne peut pas déclencher de sonnerie web.
        </p>
      </div>

      {/* Create / Edit Alarm Modal */}
      {isModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="alarm-modal-title"
        >
          <div
            className="w-full max-w-md rounded-3xl border border-[var(--border-subtle)] bg-[var(--surface)] p-6"
            style={{ boxShadow: 'var(--shadow-card)' }}
          >
            <div className="flex items-center justify-between mb-5">
              <h3
                id="alarm-modal-title"
                className="text-base font-semibold text-[var(--text-primary)]"
              >
                {editingId ? "Modifier l'alarme" : 'Nouvelle alarme'}
              </h3>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                aria-label="Fermer"
                className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-muted)]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-5">
              {/* Time Picker */}
              <div className="flex items-center justify-center gap-3 py-2">
                <label className="flex flex-col items-center gap-1">
                  <span className="text-[11px] text-[var(--text-secondary)]">Heure</span>
                  <input
                    type="number"
                    min={0}
                    max={23}
                    value={formHour}
                    onChange={(e) =>
                      setFormHour(
                        Math.max(0, Math.min(23, parseInt(e.target.value || '0', 10) || 0))
                      )
                    }
                    className="w-20 h-16 text-center rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] text-3xl font-light tabular-nums text-[var(--text-primary)]"
                  />
                </label>
                <span className="text-3xl font-light text-[var(--text-secondary)] mt-4">
                  :
                </span>
                <label className="flex flex-col items-center gap-1">
                  <span className="text-[11px] text-[var(--text-secondary)]">Minute</span>
                  <input
                    type="number"
                    min={0}
                    max={59}
                    value={formMinute}
                    onChange={(e) =>
                      setFormMinute(
                        Math.max(0, Math.min(59, parseInt(e.target.value || '0', 10) || 0))
                      )
                    }
                    className="w-20 h-16 text-center rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] text-3xl font-light tabular-nums text-[var(--text-primary)]"
                  />
                </label>
              </div>

              {/* Label */}
              <label className="block">
                <span className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                  Libellé
                </span>
                <input
                  type="text"
                  maxLength={40}
                  value={formLabel}
                  onChange={(e) => setFormLabel(e.target.value)}
                  placeholder="Ex. Réveil, Réunion, Méditation"
                  className="w-full h-11 px-3.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] text-sm text-[var(--text-primary)]"
                />
              </label>

              {/* Repeat mode */}
              <div>
                <span className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                  Répétition
                </span>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: 'once', label: 'Une fois' },
                      { id: 'daily', label: 'Tous les jours' },
                      { id: 'custom', label: 'Jours précis' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setFormRepeatMode(opt.id)}
                      className={`min-h-[38px] px-2.5 py-1.5 rounded-xl border text-xs font-medium transition-colors whitespace-nowrap ${
                        formRepeatMode === opt.id
                          ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--text-primary)]'
                          : 'border-[var(--border-subtle)] bg-[var(--surface-elevated)] text-[var(--text-secondary)]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                {formRepeatMode === 'custom' && (
                  <div className="mt-3 flex items-center justify-between gap-1">
                    {ORDERED_WEEKDAYS.map((wd) => {
                      const active = formRepeatDays.includes(wd.day);
                      return (
                        <button
                          key={wd.day}
                          type="button"
                          onClick={() => toggleFormDay(wd.day)}
                          aria-label={wd.full}
                          aria-pressed={active}
                          className={`h-9 flex-1 rounded-xl border text-xs font-medium transition-colors ${
                            active
                              ? 'border-[var(--accent)] bg-[var(--accent)] text-white dark:text-[#101114]'
                              : 'border-[var(--border-subtle)] bg-[var(--surface-elevated)] text-[var(--text-secondary)]'
                          }`}
                        >
                          {wd.short}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Sound */}
              <div>
                <span className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                  Sonnerie
                </span>
                <div className="flex items-center gap-2">
                  <select
                    value={formSound}
                    onChange={(e) => setFormSound(e.target.value as AlertSoundId)}
                    className="flex-1 h-11 px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] text-sm text-[var(--text-primary)]"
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
                        formSound,
                        settings.masterVolume,
                        settings.isMuted
                      )
                    }
                    className="min-h-[44px] px-3.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--surface-muted)] flex items-center gap-1.5 whitespace-nowrap shrink-0"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                    Écouter
                  </button>
                </div>
              </div>

              {/* Submit */}
              <div className="pt-2 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="min-h-[44px] px-4 py-2 rounded-xl border border-[var(--border-subtle)] text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="min-h-[44px] px-5 py-2 rounded-xl bg-[var(--accent)] text-white dark:text-[#101114] text-sm font-semibold hover:opacity-90"
                >
                  Enregistrer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
