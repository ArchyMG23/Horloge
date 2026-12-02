import { Minimize2, SlidersHorizontal } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useClock } from '../context/ClockContext';
import {
  findNextAlarm,
  formatFullDateFrench,
  formatUtcOffset,
  formatWeekdayFrench,
  getTimeParts,
  getTimeZoneOffsetMinutes,
} from '../utils/time';
import { AmbientVisualLayer } from './AmbientVisualLayer';
import { AnalogClock } from './AnalogClock';
import { SolarLunarCycle } from './SolarLunarCycle';
import { WorldMapBackdrop } from './WorldMapBackdrop';

export function DeskClockView() {
  const {
    isDeskClockOpen,
    exitDeskClock,
    now,
    localTimeZone,
    settings,
    updateSettings,
    updateDeskClockPrefs,
    worldCities,
    alarms,
    resolvedDark,
  } = useClock();

  const [controlsVisible, setControlsVisible] = useState(true);
  const [customizeOpen, setCustomizeOpen] = useState(false);
  const hideTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (!isDeskClockOpen) return;

    const showTemporarily = () => {
      setControlsVisible(true);
      if (hideTimerRef.current !== null) {
        window.clearTimeout(hideTimerRef.current);
      }
      if (!customizeOpen) {
        hideTimerRef.current = window.setTimeout(() => {
          setControlsVisible(false);
        }, 3200);
      }
    };

    showTemporarily();
    window.addEventListener('mousemove', showTemporarily);
    window.addEventListener('touchstart', showTemporarily);
    window.addEventListener('keydown', showTemporarily);

    return () => {
      if (hideTimerRef.current !== null) {
        window.clearTimeout(hideTimerRef.current);
      }
      window.removeEventListener('mousemove', showTemporarily);
      window.removeEventListener('touchstart', showTemporarily);
      window.removeEventListener('keydown', showTemporarily);
    };
  }, [isDeskClockOpen, customizeOpen]);

  if (!isDeskClockOpen) return null;

  const prefs = settings.deskClock;
  const parts = getTimeParts(now, settings.use24Hour);
  const weekday = formatWeekdayFrench(now);
  const fullDate = formatFullDateFrench(now);
  const localOffset = getTimeZoneOffsetMinutes(now, localTimeZone);
  const utcLabel = formatUtcOffset(localOffset);
  const pinnedCities = worldCities.slice(0, 4);
  const nextAlarm = findNextAlarm(alarms, now);

  const isPureBlack = prefs.pureBlack;

  return (
    <div
      className={`fixed inset-0 z-50 flex flex-col justify-between select-none transition-colors duration-300 ${
        isPureBlack
          ? 'bg-[#07080A] text-[#F5F5F7]'
          : 'bg-[var(--bg)] text-[var(--text-primary)]'
      }`}
      role="dialog"
      aria-modal="true"
      aria-label="Horloge de bureau plein écran"
    >
      <WorldMapBackdrop variant="desk" />
      <AmbientVisualLayer variant="desk" />

      {/* Top Floating Bar (Auto-hides) */}
      <div
        className={`relative z-10 flex items-center justify-between px-6 py-5 transition-opacity duration-300 ${
          controlsVisible || customizeOpen
            ? 'opacity-100 pointer-events-auto'
            : 'opacity-0 pointer-events-none'
        }`}
      >
        <span
          className={`text-xs font-medium tracking-wide ${
            isPureBlack ? 'text-[#92949B]' : 'text-[var(--text-secondary)]'
          }`}
        >
          Mode bureau · Touche F ou Échap pour quitter
        </span>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setCustomizeOpen((v) => !v)}
            className={`min-h-[40px] px-3.5 py-2 rounded-xl border text-xs font-medium flex items-center gap-2 transition-colors ${
              isPureBlack
                ? 'border-white/12 bg-white/6 text-[#F5F5F7] hover:bg-white/12'
                : 'border-[var(--border-subtle)] bg-[var(--surface)] text-[var(--text-primary)] hover:bg-[var(--surface-muted)]'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            Affichage
          </button>

          <button
            type="button"
            onClick={exitDeskClock}
            className={`min-h-[40px] px-3.5 py-2 rounded-xl border text-xs font-medium flex items-center gap-2 transition-colors ${
              isPureBlack
                ? 'border-white/12 bg-white/6 text-[#F5F5F7] hover:bg-white/12'
                : 'border-[var(--border-subtle)] bg-[var(--surface)] text-[var(--text-primary)] hover:bg-[var(--surface-muted)]'
            }`}
          >
            <Minimize2 className="w-3.5 h-3.5" />
            Quitter
          </button>
        </div>
      </div>

      {/* Centered Clock Composition */}
      <main className="relative z-10 flex-1 flex flex-col items-center justify-center px-6 text-center gap-4">
        {(prefs.showSolarArc ?? true) && (
          <SolarLunarCycle
            variant="desk"
            forceDarkSurface={isPureBlack || resolvedDark}
          />
        )}

        {prefs.displayMode === 'digital' ? (
          <div
            className="font-clock-mono font-normal tracking-tight tabular-nums leading-none flex items-baseline justify-center"
            style={{ fontSize: 'clamp(3.75rem, 15.5vw, 13.5rem)' }}
          >
            <span>{parts.hours}</span>
            <span className="opacity-30 mx-1 sm:mx-3">:</span>
            <span>{parts.minutes}</span>
            {prefs.showSeconds && (
              <>
                <span className="opacity-30 mx-1 sm:mx-3">:</span>
                <span>{parts.seconds}</span>
              </>
            )}
            {!settings.use24Hour && parts.period && (
              <span className="ml-4 text-2xl sm:text-4xl font-light opacity-60 uppercase">
                {parts.period}
              </span>
            )}
          </div>
        ) : (
          <div className="flex flex-col items-center gap-6">
            <AnalogClock
              size={380}
              showSeconds={prefs.showSeconds}
              onDarkSurface={isPureBlack || resolvedDark}
              adaptiveDayNight={settings.adaptiveDayNightDial}
              nextAlarmDate={nextAlarm?.triggerDate ?? null}
            />
            <div className="text-2xl sm:text-3xl font-light tabular-nums opacity-80">
              {parts.hours}:{parts.minutes}
              {prefs.showSeconds ? `:${parts.seconds}` : ''}
            </div>
          </div>
        )}

        {(prefs.showWeekday || prefs.showDate || prefs.showTimezone) && (
          <div
            className={`mt-6 sm:mt-8 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-base sm:text-xl ${
              isPureBlack ? 'text-[#92949B]' : 'text-[var(--text-secondary)]'
            }`}
          >
            {prefs.showWeekday && (
              <span
                className={`font-medium ${
                  isPureBlack ? 'text-[#F5F5F7]' : 'text-[var(--text-primary)]'
                }`}
              >
                {weekday}
              </span>
            )}
            {prefs.showWeekday && prefs.showDate && <span aria-hidden="true">·</span>}
            {prefs.showDate && <span>{fullDate}</span>}
            {(prefs.showWeekday || prefs.showDate) && prefs.showTimezone && (
              <span aria-hidden="true">·</span>
            )}
            {prefs.showTimezone && (
              <span className="tabular-nums">
                {localTimeZone.replace(/_/g, ' ')} ({utcLabel})
              </span>
            )}
          </div>
        )}
      </main>

      {/* Bottom Strip: Pinned World Clocks or Customize Drawer */}
      <div className="relative z-10 px-6 pb-6 pt-2 flex flex-col items-center gap-4">
        {customizeOpen && (
          <div
            className={`w-full max-w-2xl rounded-2xl border p-4 flex flex-wrap items-center justify-center gap-2 ${
              isPureBlack
                ? 'border-white/12 bg-[#141519]'
                : 'border-[var(--border-subtle)] bg-[var(--surface)]'
            }`}
          >
            {(
              [
                { key: 'showSeconds', label: 'Secondes' },
                { key: 'showWeekday', label: 'Jour' },
                { key: 'showDate', label: 'Date' },
                { key: 'showTimezone', label: 'Fuseau' },
                { key: 'showWorldClocks', label: 'Villes' },
                { key: 'pureBlack', label: 'Noir pur' },
              ] as const
            ).map((item) => {
              const active = prefs[item.key];
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => updateDeskClockPrefs({ [item.key]: !active })}
                  className={`min-h-[36px] px-3 py-1.5 rounded-xl border text-xs font-medium transition-colors ${
                    active
                      ? 'border-[#A5B8FF] bg-[#A5B8FF]/15 text-[#A5B8FF]'
                      : isPureBlack
                      ? 'border-white/10 text-[#92949B] hover:text-white'
                      : 'border-[var(--border-subtle)] text-[var(--text-secondary)]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}

            <button
              type="button"
              onClick={() =>
                updateDeskClockPrefs({
                  showSolarArc: !(prefs.showSolarArc ?? true),
                })
              }
              className={`min-h-[36px] px-3 py-1.5 rounded-xl border text-xs font-medium transition-colors ${
                prefs.showSolarArc ?? true
                  ? 'border-[#A5B8FF] bg-[#A5B8FF]/15 text-[#A5B8FF]'
                  : isPureBlack
                  ? 'border-white/10 text-[#92949B] hover:text-white'
                  : 'border-[var(--border-subtle)] text-[var(--text-secondary)]'
              }`}
            >
              Courbe solaire
            </button>

            <button
              type="button"
              onClick={() =>
                updateSettings({
                  showWorldMapBackground: !settings.showWorldMapBackground,
                })
              }
              className={`min-h-[36px] px-3 py-1.5 rounded-xl border text-xs font-medium transition-colors ${
                settings.showWorldMapBackground
                  ? 'border-[#A5B8FF] bg-[#A5B8FF]/15 text-[#A5B8FF]'
                  : isPureBlack
                  ? 'border-white/10 text-[#92949B] hover:text-white'
                  : 'border-[var(--border-subtle)] text-[var(--text-secondary)]'
              }`}
            >
              Carte du monde
            </button>

            <button
              type="button"
              onClick={() =>
                updateDeskClockPrefs({
                  displayMode: prefs.displayMode === 'digital' ? 'analog' : 'digital',
                })
              }
              className={`min-h-[36px] px-3 py-1.5 rounded-xl border text-xs font-medium transition-colors ${
                isPureBlack
                  ? 'border-white/12 text-[#F5F5F7] hover:bg-white/10'
                  : 'border-[var(--border-subtle)] text-[var(--text-primary)]'
              }`}
            >
              {prefs.displayMode === 'digital' ? 'Passer en analogique' : 'Passer en numérique'}
            </button>
          </div>
        )}

        {prefs.showWorldClocks && pinnedCities.length > 0 && (
          <div className="w-full max-w-3xl flex flex-wrap items-center justify-center gap-x-8 gap-y-2">
            {pinnedCities.map((city) => {
              const cp = getTimeParts(now, settings.use24Hour, city.timeZone);
              return (
                <div
                  key={city.id}
                  className="flex items-baseline gap-2 text-xs sm:text-sm"
                >
                  <span
                    className={
                      isPureBlack ? 'text-[#92949B]' : 'text-[var(--text-secondary)]'
                    }
                  >
                    {city.name}
                  </span>
                  <span
                    className={`font-medium tabular-nums ${
                      isPureBlack ? 'text-[#F5F5F7]' : 'text-[var(--text-primary)]'
                    }`}
                  >
                    {cp.hours}:{cp.minutes}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
