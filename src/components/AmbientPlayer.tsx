import {
  CloudRain,
  Flame,
  Pause,
  Play,
  Radio,
  Square,
  Trees,
  Volume2,
  VolumeX,
  Waves,
  Wind,
} from 'lucide-react';
import { AMBIENT_TRACKS } from '../audio/soundEngine';
import { useClock } from '../context/ClockContext';
import { AmbientTrackId } from '../types/clock';

const TRACK_ICONS: Record<AmbientTrackId, typeof CloudRain> = {
  rain: CloudRain,
  forest: Trees,
  ocean: Waves,
  'white-noise': Radio,
  fireplace: Flame,
  'soft-wind': Wind,
};

export function AmbientPlayer({ compact = false }: { compact?: boolean }) {
  const {
    ambient,
    toggleAmbientTrack,
    setAmbientTrackVolume,
    stopAllAmbient,
    activeAmbientCount,
    settings,
    updateSettings,
  } = useClock();

  return (
    <section
      aria-label="Lecteur de sons ambiants"
      className={`rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface)] ${
        compact ? 'p-4' : 'p-6'
      }`}
      style={{ boxShadow: 'var(--shadow-soft)' }}
    >
      <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
        <div>
          <h2 className="text-base font-semibold tracking-tight text-[var(--text-primary)]">
            Sons ambiants
          </h2>
          <p className="text-xs text-[var(--text-secondary)] mt-0.5">
            {activeAmbientCount > 0
              ? `${activeAmbientCount} ambiance${activeAmbientCount > 1 ? 's' : ''} en lecture continue`
              : 'Sélectionnez une ou plusieurs textures sonores'}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => updateSettings({ isMuted: !settings.isMuted })}
              className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-muted)] transition-colors"
              aria-label={settings.isMuted ? 'Réactiver le son' : 'Couper le son'}
              title={settings.isMuted ? 'Réactiver le son' : 'Couper le son'}
            >
              {settings.isMuted || settings.masterVolume === 0 ? (
                <VolumeX className="w-4 h-4" />
              ) : (
                <Volume2 className="w-4 h-4" />
              )}
            </button>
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
              className="soft-slider w-24 sm:w-28"
            />
          </div>

          {activeAmbientCount > 0 && (
            <button
              type="button"
              onClick={stopAllAmbient}
              className="min-h-[38px] px-3 py-1.5 rounded-xl border border-[var(--border-subtle)] text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-muted)] transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <Square className="w-3 h-3 fill-current" />
              Tout arrêter
            </button>
          )}
        </div>
      </div>

      <div
        className={`grid gap-3 ${
          compact ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
        }`}
      >
        {AMBIENT_TRACKS.map((track) => {
          const Icon = TRACK_ICONS[track.id];
          const isActive = ambient.activeTracks[track.id];
          const vol = ambient.volumes[track.id] ?? 0.6;

          return (
            <div
              key={track.id}
              className={`rounded-xl border p-3.5 transition-colors ${
                isActive
                  ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                  : 'border-[var(--border-subtle)] bg-[var(--surface-elevated)]'
              }`}
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
                      isActive
                        ? 'bg-[var(--accent)] text-white dark:text-[#101114]'
                        : 'bg-[var(--surface-muted)] text-[var(--text-secondary)]'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-[var(--text-primary)] truncate">
                      {track.label}
                    </div>
                    <div className="text-xs text-[var(--text-secondary)] truncate">
                      {track.description}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => toggleAmbientTrack(track.id)}
                  aria-label={
                    isActive
                      ? `Mettre en pause ${track.label}`
                      : `Lire ${track.label}`
                  }
                  aria-pressed={isActive}
                  className={`min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl transition-colors shrink-0 ${
                    isActive
                      ? 'bg-[var(--accent)] text-white dark:text-[#101114]'
                      : 'border border-[var(--border-subtle)] bg-[var(--surface)] text-[var(--text-primary)] hover:bg-[var(--surface-muted)]'
                  }`}
                >
                  {isActive ? (
                    <Pause className="w-4 h-4 fill-current" />
                  ) : (
                    <Play className="w-4 h-4 fill-current ml-0.5" />
                  )}
                </button>
              </div>

              <div className="mt-3 flex items-center gap-2.5">
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.01}
                  value={vol}
                  onChange={(e) =>
                    setAmbientTrackVolume(track.id, Number(e.target.value))
                  }
                  aria-label={`Volume ${track.label}`}
                  className="soft-slider flex-1"
                />
                <span className="text-xs text-[var(--text-secondary)] tabular-nums w-8 text-right">
                  {Math.round(vol * 100)}%
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
