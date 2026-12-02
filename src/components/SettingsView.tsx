import { RotateCcw, Volume2 } from 'lucide-react';
import { ALERT_SOUNDS, soundEngine } from '../audio/soundEngine';
import { useClock } from '../context/ClockContext';
import { AlertSoundId, MiniClockMode, ThemeMode } from '../types/clock';
import { AmbientPlayer } from './AmbientPlayer';
import { PWAInstallButton } from './PWAInstallButton';

function ToggleRow({
  label,
  description,
  checked,
  onChange,
}: {
  label: string;
  description?: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <div className="py-4 flex items-center justify-between gap-4">
      <div className="min-w-0">
        <div className="text-sm font-medium text-[var(--text-primary)]">{label}</div>
        {description && (
          <div className="text-xs text-[var(--text-secondary)] mt-0.5">
            {description}
          </div>
        )}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ${
          checked ? 'bg-[var(--accent)]' : 'bg-[var(--surface-muted)]'
        }`}
      >
        <span
          className={`pointer-events-none inline-block h-6 w-6 transform rounded-full bg-white shadow transition duration-200 ${
            checked ? 'translate-x-5' : 'translate-x-0'
          }`}
        />
      </button>
    </div>
  );
}

export function SettingsView() {
  const {
    settings,
    updateSettings,
    updateDeskClockPrefs,
    updateMiniClockPrefs,
    resetAllSettings,
    setTimerPreset,
  } = useClock();

  return (
    <div className="space-y-6 max-w-3xl mx-auto">
      {/* Appearance */}
      <section
        className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface)] p-6"
        style={{ boxShadow: 'var(--shadow-soft)' }}
      >
        <h2 className="text-base font-semibold text-[var(--text-primary)] mb-1">
          Apparence
        </h2>
        <p className="text-xs text-[var(--text-secondary)] mb-4">
          Le mode Solaire adapte automatiquement le thème et l'arrière-plan à la courbe du soleil et de la lune.
        </p>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {(
            [
              { id: 'solar', label: 'Solaire (Jour/Nuit)' },
              { id: 'dark', label: 'Sombre' },
              { id: 'light', label: 'Clair' },
              { id: 'system', label: 'Système' },
            ] as { id: ThemeMode; label: string }[]
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => updateSettings({ theme: opt.id })}
              aria-pressed={settings.theme === opt.id}
              className={`min-h-[44px] px-3 py-2.5 rounded-xl border text-xs sm:text-sm font-medium transition-colors whitespace-nowrap ${
                settings.theme === opt.id
                  ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--text-primary)]'
                  : 'border-[var(--border-subtle)] bg-[var(--surface-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <div className="mt-5 pt-2 border-t border-[var(--border-subtle)] divide-y divide-[var(--border-subtle)]">
          <ToggleRow
            label="Carte du monde animée en arrière-plan"
            description="Affiche une carte mondiale floutée et lumineuse en mode normal et en mode bureau"
            checked={settings.showWorldMapBackground}
            onChange={(v) => updateSettings({ showWorldMapBackground: v })}
          />
          <ToggleRow
            label="Animations d'écran liées aux sons ambiants"
            description="Déclenche une animation atmosphérique (pluie, lucioles, vagues, braises, brise) selon l'ambiance active"
            checked={settings.showAmbientVisuals}
            onChange={(v) => updateSettings({ showAmbientVisuals: v })}
          />
        </div>
      </section>

      {/* Clock Settings */}
      <section
        className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface)] px-6 py-2 divide-y divide-[var(--border-subtle)]"
        style={{ boxShadow: 'var(--shadow-soft)' }}
      >
        <div className="py-4">
          <h2 className="text-base font-semibold text-[var(--text-primary)]">
            Horloge principale
          </h2>
        </div>

        <ToggleRow
          label="Format 24 heures"
          description="Affiche l'heure de 00:00 à 23:59 par défaut"
          checked={settings.use24Hour}
          onChange={(v) => updateSettings({ use24Hour: v })}
        />

        <ToggleRow
          label="Afficher les secondes"
          description="Affiche les secondes sur l'horloge et les fuseaux horaires"
          checked={settings.showSeconds}
          onChange={(v) => updateSettings({ showSeconds: v })}
        />

        <ToggleRow
          label="Afficher la date"
          description="Affiche le jour de la semaine et la date complète"
          checked={settings.showDate}
          onChange={(v) => updateSettings({ showDate: v })}
        />

        <ToggleRow
          label="Message d'accueil"
          description="Affiche Bonjour, Bon après-midi ou Bonsoir selon l'heure"
          checked={settings.showGreeting}
          onChange={(v) => updateSettings({ showGreeting: v })}
        />

        <div className="py-4 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="text-sm font-medium text-[var(--text-primary)]">
              Mode d'affichage
            </div>
            <div className="text-xs text-[var(--text-secondary)] mt-0.5">
              Horloge numérique ou cadran analogique
            </div>
          </div>
          <div className="inline-flex p-1 rounded-xl bg-[var(--surface-muted)] border border-[var(--border-subtle)]">
            <button
              type="button"
              onClick={() => updateSettings({ clockMode: 'digital' })}
              className={`min-h-[36px] px-3.5 py-1 rounded-lg text-xs font-medium transition-colors ${
                settings.clockMode === 'digital'
                  ? 'bg-[var(--surface)] text-[var(--text-primary)] shadow-sm'
                  : 'text-[var(--text-secondary)]'
              }`}
            >
              Numérique
            </button>
            <button
              type="button"
              onClick={() => updateSettings({ clockMode: 'analog' })}
              className={`min-h-[36px] px-3.5 py-1 rounded-lg text-xs font-medium transition-colors ${
                settings.clockMode === 'analog'
                  ? 'bg-[var(--surface)] text-[var(--text-primary)] shadow-sm'
                  : 'text-[var(--text-secondary)]'
              }`}
            >
              Analogique
            </button>
          </div>
        </div>

        <ToggleRow
          label="Cadran analogique jour/nuit automatique"
          description="Allume le cadran pendant la journée (06h30–18h30) et le passe en mode sombre la nuit"
          checked={settings.adaptiveDayNightDial}
          onChange={(v) => updateSettings({ adaptiveDayNightDial: v })}
        />

        <ToggleRow
          label="Mode Mini Horloge flottante"
          description="Affiche une horloge miniature persistante superposable en mode fenêtre ou Picture-in-Picture"
          checked={settings.miniClock.open}
          onChange={(v) => updateMiniClockPrefs({ open: v })}
        />

        <div className="py-4 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="text-sm font-medium text-[var(--text-primary)]">
              Forme de la Mini Horloge
            </div>
            <div className="text-xs text-[var(--text-secondary)] mt-0.5">
              Choisissez le style par défaut de votre mini horloge
            </div>
          </div>
          <div className="inline-flex p-1 rounded-xl bg-[var(--surface-muted)] border border-[var(--border-subtle)]">
            {(
              [
                { id: 'analog', label: 'Analogique' },
                { id: 'digital', label: 'Numérique' },
                { id: 'compact', label: 'Compacte' },
              ] as { id: MiniClockMode; label: string }[]
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => updateMiniClockPrefs({ mode: opt.id })}
                className={`min-h-[36px] px-3 py-1 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  settings.miniClock.mode === opt.id
                    ? 'bg-[var(--surface)] text-[var(--text-primary)] shadow-sm'
                    : 'text-[var(--text-secondary)]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Sound & Behavior */}
      <section
        className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface)] px-6 py-2 divide-y divide-[var(--border-subtle)]"
        style={{ boxShadow: 'var(--shadow-soft)' }}
      >
        <div className="py-4">
          <h2 className="text-base font-semibold text-[var(--text-primary)]">
            Son et comportement
          </h2>
        </div>

        <div className="py-4 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="text-sm font-medium text-[var(--text-primary)]">
              Volume principal
            </div>
            <div className="text-xs text-[var(--text-secondary)] mt-0.5">
              Contrôle les alarmes, le minuteur et les sons ambiants
            </div>
          </div>
          <div className="flex items-center gap-3 w-full sm:w-56">
            <input
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={settings.isMuted ? 0 : settings.masterVolume}
              onChange={(e) =>
                updateSettings({
                  masterVolume: Number(e.target.value),
                  isMuted: false,
                })
              }
              aria-label="Volume principal"
              className="soft-slider flex-1"
            />
            <span className="text-xs font-medium tabular-nums text-[var(--text-secondary)] w-9 text-right">
              {settings.isMuted ? '0%' : `${Math.round(settings.masterVolume * 100)}%`}
            </span>
          </div>
        </div>

        <div className="py-4 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="text-sm font-medium text-[var(--text-primary)]">
              Sonnerie d'alarme par défaut
            </div>
          </div>
          <div className="flex items-center gap-2">
            <select
              value={settings.alarmSound}
              onChange={(e) =>
                updateSettings({ alarmSound: e.target.value as AlertSoundId })
              }
              className="h-10 px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] text-sm text-[var(--text-primary)]"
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
                  settings.alarmSound,
                  settings.masterVolume,
                  settings.isMuted
                )
              }
              aria-label="Tester la sonnerie d'alarme"
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] text-[var(--text-primary)] hover:bg-[var(--surface-muted)]"
            >
              <Volume2 className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="py-4 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="text-sm font-medium text-[var(--text-primary)]">
              Sonnerie du minuteur
            </div>
          </div>
          <div className="flex items-center gap-2">
            <select
              value={settings.timerSound}
              onChange={(e) =>
                updateSettings({ timerSound: e.target.value as AlertSoundId })
              }
              className="h-10 px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] text-sm text-[var(--text-primary)]"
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
              aria-label="Tester la sonnerie du minuteur"
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] text-[var(--text-primary)] hover:bg-[var(--surface-muted)]"
            >
              <Volume2 className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="py-4 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="text-sm font-medium text-[var(--text-primary)]">
              Durée par défaut du minuteur
            </div>
          </div>
          <select
            value={settings.defaultTimerSeconds}
            onChange={(e) => {
              const sec = Number(e.target.value);
              updateSettings({ defaultTimerSeconds: sec });
              setTimerPreset(sec);
            }}
            className="h-10 px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] text-sm text-[var(--text-primary)]"
          >
            <option value={60}>1 minute</option>
            <option value={300}>5 minutes</option>
            <option value={600}>10 minutes</option>
            <option value={900}>15 minutes</option>
            <option value={1500}>25 minutes</option>
            <option value={1800}>30 minutes</option>
            <option value={3600}>60 minutes</option>
          </select>
        </div>

        <div className="py-4 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="text-sm font-medium text-[var(--text-primary)]">
              Durée du rappel (Snooze)
            </div>
          </div>
          <select
            value={settings.snoozeDurationMinutes}
            onChange={(e) =>
              updateSettings({ snoozeDurationMinutes: Number(e.target.value) })
            }
            className="h-10 px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] text-sm text-[var(--text-primary)]"
          >
            <option value={5}>5 minutes</option>
            <option value={9}>9 minutes</option>
            <option value={10}>10 minutes</option>
            <option value={15}>15 minutes</option>
          </select>
        </div>
      </section>

      {/* Desk Clock Preferences */}
      <section
        className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface)] px-6 py-2 divide-y divide-[var(--border-subtle)]"
        style={{ boxShadow: 'var(--shadow-soft)' }}
      >
        <div className="py-4">
          <h2 className="text-base font-semibold text-[var(--text-primary)]">
            Préférences de l'Horloge de bureau
          </h2>
          <p className="text-xs text-[var(--text-secondary)] mt-0.5">
            Appuyez sur la touche F à tout moment pour ouvrir le mode plein écran.
          </p>
        </div>

        <ToggleRow
          label="Fond noir OLED pur"
          description="Utilise un fond noir profond pour un affichage prolongé sur écran"
          checked={settings.deskClock.pureBlack}
          onChange={(v) => updateDeskClockPrefs({ pureBlack: v })}
        />

        <ToggleRow
          label="Afficher les secondes"
          checked={settings.deskClock.showSeconds}
          onChange={(v) => updateDeskClockPrefs({ showSeconds: v })}
        />

        <ToggleRow
          label="Afficher le jour de la semaine"
          checked={settings.deskClock.showWeekday}
          onChange={(v) => updateDeskClockPrefs({ showWeekday: v })}
        />

        <ToggleRow
          label="Afficher la date complète"
          checked={settings.deskClock.showDate}
          onChange={(v) => updateDeskClockPrefs({ showDate: v })}
        />

        <ToggleRow
          label="Afficher le fuseau horaire"
          checked={settings.deskClock.showTimezone}
          onChange={(v) => updateDeskClockPrefs({ showTimezone: v })}
        />

        <ToggleRow
          label="Afficher les horloges mondiales"
          description="Affiche discrètement vos 4 premières villes en bas de l'écran"
          checked={settings.deskClock.showWorldClocks}
          onChange={(v) => updateDeskClockPrefs({ showWorldClocks: v })}
        />
      </section>

      {/* Installation PWA (Windows / Android) */}
      <section
        className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface)] p-6"
        style={{ boxShadow: 'var(--shadow-soft)' }}
      >
        <PWAInstallButton variant="settings" />
      </section>

      {/* Ambient Sound Settings */}
      <AmbientPlayer compact />

      {/* Reset Settings */}
      <div className="flex justify-end pb-4">
        <button
          type="button"
          onClick={resetAllSettings}
          className="min-h-[42px] px-4 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-muted)] transition-colors flex items-center gap-2"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Réinitialiser les réglages par défaut
        </button>
      </div>
    </div>
  );
}
