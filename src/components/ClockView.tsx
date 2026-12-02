import { AlarmClock, Globe, Maximize2, PictureInPicture2 } from 'lucide-react';
import { useClock } from '../context/ClockContext';
import {
  findNextAlarm,
  formatDurationFrench,
  formatFullDateFrench,
  formatUtcOffset,
  formatWeekdayFrench,
  getFrenchGreeting,
  getTimeParts,
  getTimeZoneOffsetMinutes,
  pad2,
} from '../utils/time';
import { AmbientPlayer } from './AmbientPlayer';
import { AnalogClock } from './AnalogClock';
import { SolarLunarCycle } from './SolarLunarCycle';

export function ClockView() {
  const {
    now,
    localTimeZone,
    settings,
    updateSettings,
    updateMiniClockPrefs,
    enterDeskClock,
    alarms,
    worldCities,
    setActiveSection,
    resolvedDark,
  } = useClock();

  const timeParts = getTimeParts(now, settings.use24Hour);
  const weekday = formatWeekdayFrench(now);
  const fullDate = formatFullDateFrench(now);
  const greeting = getFrenchGreeting(now);
  const localOffset = getTimeZoneOffsetMinutes(now, localTimeZone);
  const utcLabel = formatUtcOffset(localOffset);

  const nextAlarm = findNextAlarm(alarms, now);
  const previewCities = worldCities.slice(0, 4);

  return (
    <div className="space-y-6">
      {/* Main Signature Clock Card */}
      <section
        aria-label="Horloge principale"
        className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--surface)] backdrop-blur-md px-5 py-6 sm:px-10 sm:py-8 flex flex-col items-center text-center"
        style={{ boxShadow: 'var(--shadow-card)' }}
      >
        {/* Integrated Signature Solar & Lunar Sky Curve */}
        <div className="w-full max-w-2xl mb-5">
          <SolarLunarCycle variant="embedded" />
        </div>

        {settings.showGreeting && (
          <p className="text-sm font-medium text-[var(--text-secondary)] mb-2 tracking-wide">
            {greeting}
          </p>
        )}

        {/* Clock Display */}
        <div
          className={`my-1 flex items-center justify-center w-full ${
            settings.clockMode === 'analog'
              ? 'min-h-[300px] sm:min-h-[430px] py-2'
              : 'min-h-[120px] sm:min-h-[160px]'
          }`}
        >
          {settings.clockMode === 'digital' ? (
            <div
              className="font-light tracking-tight text-[var(--text-primary)] tabular-nums select-none leading-none flex items-baseline justify-center"
              style={{ fontSize: 'clamp(3.25rem, 9.5vw, 7.25rem)' }}
            >
              <span>{timeParts.hours}</span>
              <span className="opacity-35 mx-1 sm:mx-2">:</span>
              <span>{timeParts.minutes}</span>
              {settings.showSeconds && (
                <>
                  <span className="opacity-35 mx-1 sm:mx-2">:</span>
                  <span className="text-[var(--text-secondary)] font-extralight">
                    {timeParts.seconds}
                  </span>
                </>
              )}
              {!settings.use24Hour && timeParts.period && (
                <span className="ml-3 text-xl sm:text-3xl font-normal text-[var(--text-secondary)] uppercase">
                  {timeParts.period}
                </span>
              )}
            </div>
          ) : (
            <div className="flex flex-col items-center gap-5 w-full max-w-[440px]">
              <AnalogClock
                size={440}
                showSeconds={settings.showSeconds}
                onDarkSurface={resolvedDark}
                adaptiveDayNight={settings.adaptiveDayNightDial}
                nextAlarmDate={nextAlarm?.triggerDate ?? null}
              />
              <div className="text-xl font-medium tabular-nums text-[var(--text-secondary)]">
                {timeParts.hours}:{timeParts.minutes}
                {settings.showSeconds ? `:${timeParts.seconds}` : ''}
                {!settings.use24Hour && timeParts.period ? ` ${timeParts.period}` : ''}
              </div>
            </div>
          )}
        </div>

        {/* Date & Local Timezone */}
        <div className="mt-4 flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 text-sm sm:text-base text-[var(--text-secondary)]">
          {settings.showDate && (
            <>
              <span className="font-medium text-[var(--text-primary)]">{weekday}</span>
              <span aria-hidden="true">·</span>
              <span>{fullDate}</span>
              <span aria-hidden="true">·</span>
            </>
          )}
          <span>{localTimeZone.replace(/_/g, ' ')}</span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">{utcLabel}</span>
        </div>

        {/* Interactive Clock Controls */}
        <div className="mt-8 pt-6 border-t border-[var(--border-subtle)] w-full max-w-2xl flex flex-wrap items-center justify-center gap-3">
          {/* Segmented control: Digital / Analog */}
          <div
            className="inline-flex items-center p-1 rounded-xl bg-[var(--surface-muted)] border border-[var(--border-subtle)]"
            role="group"
            aria-label="Mode d'affichage de l'horloge"
          >
            <button
              type="button"
              onClick={() => updateSettings({ clockMode: 'digital' })}
              className={`min-h-[36px] px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                settings.clockMode === 'digital'
                  ? 'bg-[var(--surface)] text-[var(--text-primary)] shadow-sm'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              Numérique
            </button>
            <button
              type="button"
              onClick={() => updateSettings({ clockMode: 'analog' })}
              className={`min-h-[36px] px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                settings.clockMode === 'analog'
                  ? 'bg-[var(--surface)] text-[var(--text-primary)] shadow-sm'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              Analogique
            </button>
          </div>

          <button
            type="button"
            onClick={() => updateSettings({ showSeconds: !settings.showSeconds })}
            aria-pressed={settings.showSeconds}
            className={`min-h-[40px] px-3.5 py-2 rounded-xl border text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              settings.showSeconds
                ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--text-primary)]'
                : 'border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            Secondes
          </button>

          <button
            type="button"
            onClick={() => updateSettings({ showDate: !settings.showDate })}
            aria-pressed={settings.showDate}
            className={`min-h-[40px] px-3.5 py-2 rounded-xl border text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              settings.showDate
                ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--text-primary)]'
                : 'border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            Date
          </button>

          <button
            type="button"
            onClick={() =>
              updateMiniClockPrefs({ open: !settings.miniClock.open })
            }
            aria-pressed={settings.miniClock.open}
            className={`min-h-[40px] px-3.5 py-2 rounded-xl border text-xs font-medium transition-colors flex items-center gap-2 whitespace-nowrap shrink-0 ${
              settings.miniClock.open
                ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--text-primary)]'
                : 'border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <PictureInPicture2 className="w-3.5 h-3.5" />
            Mini horloge
          </button>

          <button
            type="button"
            onClick={enterDeskClock}
            className="min-h-[40px] px-4 py-2 rounded-xl bg-[var(--accent)] text-white dark:text-[#101114] text-xs font-semibold transition-opacity hover:opacity-90 flex items-center gap-2 whitespace-nowrap shrink-0"
          >
            <Maximize2 className="w-3.5 h-3.5" />
            Horloge de bureau (F)
          </button>
        </div>
      </section>

      {/* Quick Glance Strip: Next Alarm + Pinned World Clocks */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <button
          type="button"
          onClick={() => setActiveSection('alarms')}
          className="text-left rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface)] p-5 hover:border-[var(--accent)] transition-colors flex flex-col justify-between"
          style={{ boxShadow: 'var(--shadow-soft)' }}
        >
          <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
            <span className="font-medium">Prochaine alarme</span>
            <AlarmClock className="w-4 h-4 text-[var(--accent)]" />
          </div>
          {nextAlarm ? (
            <div className="mt-3">
              <div className="text-2xl font-semibold tabular-nums text-[var(--text-primary)]">
                {pad2(nextAlarm.triggerDate.getHours())}:
                {pad2(nextAlarm.triggerDate.getMinutes())}
              </div>
              <div className="text-xs text-[var(--text-secondary)] mt-1">
                {nextAlarm.alarm.label || 'Alarme'} · dans{' '}
                {formatDurationFrench(nextAlarm.deltaMs)}
              </div>
            </div>
          ) : (
            <div className="mt-3">
              <div className="text-base font-medium text-[var(--text-primary)]">
                Aucune alarme active
              </div>
              <div className="text-xs text-[var(--text-secondary)] mt-1">
                Touchez pour configurer vos réveils
              </div>
            </div>
          )}
        </button>

        <div
          className="lg:col-span-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface)] p-5"
          style={{ boxShadow: 'var(--shadow-soft)' }}
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-medium text-[var(--text-secondary)]">
              Fuseaux horaires favoris
            </span>
            <button
              type="button"
              onClick={() => setActiveSection('world-clock')}
              className="text-xs font-medium text-[var(--accent)] hover:underline flex items-center gap-1 whitespace-nowrap shrink-0"
            >
              <Globe className="w-3.5 h-3.5" />
              Voir tout
            </button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {previewCities.map((city) => {
              const parts = getTimeParts(now, settings.use24Hour, city.timeZone);
              const cityOffset = getTimeZoneOffsetMinutes(now, city.timeZone);
              return (
                <div
                  key={city.id}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] p-3"
                >
                  <div className="text-xs font-medium text-[var(--text-primary)] truncate">
                    {city.name}
                  </div>
                  <div className="text-lg font-semibold tabular-nums text-[var(--text-primary)] mt-1">
                    {parts.hours}:{parts.minutes}
                  </div>
                  <div className="text-[11px] text-[var(--text-secondary)] tabular-nums mt-0.5">
                    {formatUtcOffset(cityOffset)}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Dedicated Ambient Sound Studio */}
      <AmbientPlayer />
    </div>
  );
}
